import Hls from 'hls.js';
import { radioBrowserService } from './radioBrowserService.ts';
import { radioStreamService } from './radioStreamService.ts';
import { historyService } from './historyService.ts';
import type { GeoStationMarker, PlayerState, Station } from '../types/radio.ts';

type Listener = (state: PlayerState) => void;

const VOLUME_STORAGE_KEY = 'rw3d_volume_v1';
const STREAM_LOAD_TIMEOUT_MS = 13_000;

export function markerToStation(marker: GeoStationMarker): Station {
  return {
    stationuuid: marker.stationuuid,
    name: marker.name,
    url: marker.url,
    urlResolved: marker.urlResolved,
    homepage: '',
    favicon: marker.favicon,
    tags: marker.tags,
    country: marker.country,
    countryCode: marker.countryCode,
    state: '',
    language: '',
    votes: 0,
    codec: marker.codec,
    bitrate: marker.bitrate,
    isHls: marker.isHls,
    isOnline: marker.isOnline,
    sslError: false,
    lastCheckOkTime: null,
    clickCount: marker.clickCount,
    clickTrend: 0,
    geoLat: marker.geoLat,
    geoLong: marker.geoLong,
    hasCoordinates: true,
  };
}

class AudioPlayerService {
  private readonly audio: HTMLAudioElement;
  private hls: Hls | null = null;
  private loadTimer: number | null = null;
  private attemptId = 0;
  private clickedThisSession = new Set<string>();
  private listeners = new Set<Listener>();

  private state: PlayerState = {
    currentStation: null,
    queue: [],
    queueIndex: -1,
    status: 'idle',
    errorMessage: null,
    usingRelay: false,
    volume: this.loadVolume(),
    muted: false,
  };

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.audio.volume = this.state.volume;

    this.audio.addEventListener('playing', () => {
      this.clearLoadTimer();
      const station = this.state.currentStation;
      if (!station) return;

      this.updateState({ status: 'playing', errorMessage: null });

      historyService.recordPlay(station);
      if (!this.clickedThisSession.has(station.stationuuid)) {
        this.clickedThisSession.add(station.stationuuid);
        radioBrowserService.registerStationClick(station.stationuuid).catch(() => {
          // Click count reporting must never disrupt audio playback
        });
      }
    });

    this.audio.addEventListener('waiting', () => {
      if (this.state.currentStation && this.state.status === 'playing') {
        this.updateState({ status: 'loading' });
      }
    });

    this.audio.addEventListener('pause', () => {
      if (this.state.currentStation && this.state.status === 'playing') {
        this.updateState({ status: 'paused' });
      }
    });

    this.audio.addEventListener('error', () => {
      this.handleStreamFailure('Stream could not be decoded or reached.');
    });
  }

  private loadVolume(): number {
    try {
      const saved = localStorage.getItem(VOLUME_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
      }
    } catch {
      // Ignore storage access errors
    }
    return 0.85;
  }

  private clearLoadTimer(): void {
    if (this.loadTimer !== null) {
      window.clearTimeout(this.loadTimer);
      this.loadTimer = null;
    }
  }

  private destroyHls(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  private updateState(partial: Partial<PlayerState>): void {
    this.state = { ...this.state, ...partial };
    const snapshot = { ...this.state };
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getState(): PlayerState {
    return { ...this.state };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  async playStation(station: Station, queue?: Station[]): Promise<void> {
    const nextQueue = queue && queue.length > 0 ? queue : [station];
    const idx = nextQueue.findIndex((s) => s.stationuuid === station.stationuuid);

    this.updateState({
      currentStation: station,
      queue: nextQueue,
      queueIndex: idx >= 0 ? idx : 0,
      status: 'loading',
      errorMessage: null,
      usingRelay: false,
    });

    const rawUrl = radioStreamService.sanitizeUrl(station.urlResolved) || radioStreamService.sanitizeUrl(station.url);
    const preferRelay = radioStreamService.shouldPreferRelay(rawUrl);
    await this.startStream(station, preferRelay);
  }

  private async startStream(station: Station, useRelay: boolean): Promise<void> {
    const currentAttempt = ++this.attemptId;
    this.clearLoadTimer();
    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();

    const { url: playbackUrl, isHls } = radioStreamService.resolvePlaybackUrl(station, useRelay);
    if (!playbackUrl) {
      this.updateState({ status: 'error', errorMessage: 'Station has no valid stream URL.' });
      return;
    }

    this.updateState({ status: 'loading', errorMessage: null, usingRelay: useRelay });

    this.loadTimer = window.setTimeout(() => {
      if (currentAttempt === this.attemptId && this.state.status === 'loading') {
        this.handleStreamFailure('Stream connection timed out.');
      }
    }, STREAM_LOAD_TIMEOUT_MS);

    if (isHls && !useRelay && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      this.hls = hls;

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (currentAttempt !== this.attemptId) return;
        if (data.fatal) {
          this.handleStreamFailure('HLS stream unavailable or blocked by CORS.');
        }
      });

      hls.loadSource(playbackUrl);
      hls.attachMedia(this.audio);
      try {
        await this.audio.play();
      } catch (err) {
        if (currentAttempt === this.attemptId) {
          this.handleStreamFailure(
            err instanceof Error ? err.message : 'Unable to start HLS playback.',
          );
        }
      }
      return;
    }

    this.audio.src = playbackUrl;
    try {
      await this.audio.play();
    } catch (err) {
      if (currentAttempt === this.attemptId) {
        this.handleStreamFailure(err instanceof Error ? err.message : 'Playback blocked or failed.');
      }
    }
  }

  private handleStreamFailure(reason: string): void {
    this.clearLoadTimer();
    const station = this.state.currentStation;
    if (!station) return;

    // One automatic fallback to the server stream relay for non-HLS HTTP/CORS issues
    if (!this.state.usingRelay && !radioStreamService.isHlsStream(station, station.urlResolved || station.url)) {
      void this.startStream(station, true);
      return;
    }

    this.destroyHls();
    this.updateState({
      status: 'error',
      errorMessage: `${reason} Retry or choose another station.`,
    });
  }

  async togglePlayPause(): Promise<void> {
    const station = this.state.currentStation;
    if (!station) return;

    if (this.state.status === 'playing') {
      this.audio.pause();
      this.updateState({ status: 'paused' });
      return;
    }

    if (this.state.status === 'error') {
      await this.retry();
      return;
    }

    if (this.state.status === 'paused' && this.audio.src) {
      this.updateState({ status: 'loading' });
      try {
        await this.audio.play();
      } catch {
        await this.startStream(station, this.state.usingRelay);
      }
      return;
    }

    await this.startStream(station, this.state.usingRelay);
  }

  async retry(): Promise<void> {
    const station = this.state.currentStation;
    if (!station) return;
    await this.startStream(station, false);
  }

  async next(): Promise<void> {
    const { queue, queueIndex } = this.state;
    if (queue.length <= 1) return;
    const nextIdx = (queueIndex + 1) % queue.length;
    await this.playStation(queue[nextIdx], queue);
  }

  async previous(): Promise<void> {
    const { queue, queueIndex } = this.state;
    if (queue.length <= 1) return;
    const prevIdx = (queueIndex - 1 + queue.length) % queue.length;
    await this.playStation(queue[prevIdx], queue);
  }

  setVolume(value: number): void {
    const clamped = Math.min(1, Math.max(0, value));
    this.audio.volume = clamped;
    this.audio.muted = clamped === 0;
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage failures
    }
    this.updateState({ volume: clamped, muted: clamped === 0 });
  }

  toggleMute(): void {
    const nextMuted = !this.state.muted;
    this.audio.muted = nextMuted;
    this.updateState({ muted: nextMuted });
  }
}

export const audioPlayerService = new AudioPlayerService();
