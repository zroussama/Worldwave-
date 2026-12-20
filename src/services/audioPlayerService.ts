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
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 3;
  private reconnectTimer: number | null = null;
  private wantsPlayback = false;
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
    this.audio.setAttribute('playsinline', 'true');
    this.audio.setAttribute('webkit-playsinline', 'true');
    this.setupMediaSession();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (this.wantsPlayback && this.state.currentStation && this.state.status === 'error') {
          this.reconnectAttempts = 0;
          void this.startStream(this.state.currentStation, this.state.usingRelay);
        }
      });
    }

    this.audio.addEventListener('playing', () => {
      this.clearLoadTimer();
      this.clearReconnectTimer();
      this.reconnectAttempts = 0;
      const station = this.state.currentStation;
      if (!station) return;

      this.updateState({ status: 'playing', errorMessage: null });
      this.syncMediaSession(station, 'playing');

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

    this.audio.addEventListener('stalled', () => {
      if (this.wantsPlayback && this.state.currentStation && this.state.status === 'playing') {
        this.scheduleReconnect('Signal interrupted. Reconnecting…');
      }
    });

    this.audio.addEventListener('pause', () => {
      if (this.state.currentStation && this.state.status === 'playing') {
        this.updateState({ status: 'paused' });
        this.syncMediaSession(this.state.currentStation, 'paused');
      }
    });

    this.audio.addEventListener('error', () => {
      this.handleStreamFailure('Stream could not be decoded or reached.');
    });
  }

  private setupMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      ms.setActionHandler('play', () => {
        void this.togglePlayPause();
      });
      ms.setActionHandler('pause', () => {
        if (this.state.status === 'playing') {
          this.wantsPlayback = false;
          this.audio.pause();
          this.updateState({ status: 'paused' });
          if (this.state.currentStation) {
            this.syncMediaSession(this.state.currentStation, 'paused');
          }
        }
      });
      ms.setActionHandler('stop', () => {
        this.wantsPlayback = false;
        this.clearLoadTimer();
        this.clearReconnectTimer();
        this.destroyHls();
        this.audio.pause();
        this.updateState({ status: 'paused' });
        if (this.state.currentStation) {
          this.syncMediaSession(this.state.currentStation, 'none');
        }
      });
      ms.setActionHandler('previoustrack', () => {
        void this.previous();
      });
      ms.setActionHandler('nexttrack', () => {
        void this.next();
      });
    } catch {
      // Some browsers reject specific MediaSession actions
    }
  }

  private syncMediaSession(station: Station | null, playbackState: MediaSessionPlaybackState): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      ms.playbackState = playbackState;
      if (!station || typeof MediaMetadata === 'undefined') {
        ms.metadata = null;
        return;
      }

      const fallbackIcon =
        typeof window !== 'undefined' ? `${window.location.origin}/worldwave-icon.jpg` : '/worldwave-icon.jpg';
      const artwork: MediaImage[] = [];
      if (station.favicon && /^https?:\/\//i.test(station.favicon)) {
        artwork.push({ src: station.favicon, sizes: '256x256' });
      }
      artwork.push({ src: fallbackIcon, sizes: '512x512', type: 'image/jpeg' });

      ms.metadata = new MediaMetadata({
        title: station.name,
        artist: station.state ? `${station.state}, ${station.country}` : station.country,
        album: 'WorldWave Live Radio',
        artwork,
      });
    } catch {
      // Ignore unsupported MediaMetadata environments
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(reason: string): void {
    const station = this.state.currentStation;
    if (!station || !this.wantsPlayback) return;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.updateState({
        status: 'error',
        errorMessage: `${reason} Retry or choose another station.`,
      });
      return;
    }

    this.reconnectAttempts += 1;
    const delayMs = Math.min(6000, 1400 * Math.pow(1.6, this.reconnectAttempts - 1));
    this.clearReconnectTimer();
    this.updateState({ status: 'loading', errorMessage: null });

    this.reconnectTimer = window.setTimeout(() => {
      if (this.wantsPlayback && this.state.currentStation?.stationuuid === station.stationuuid) {
        void this.startStream(station, this.state.usingRelay);
      }
    }, delayMs);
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

    this.wantsPlayback = true;
    this.reconnectAttempts = 0;
    this.clearReconnectTimer();

    this.updateState({
      currentStation: station,
      queue: nextQueue,
      queueIndex: idx >= 0 ? idx : 0,
      status: 'loading',
      errorMessage: null,
      usingRelay: false,
    });
    this.syncMediaSession(station, 'paused');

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

    // Gentle reconnect attempts before surfacing a hard error (handles mobile handoffs)
    if (this.wantsPlayback && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.scheduleReconnect(reason);
      return;
    }

    this.destroyHls();
    this.syncMediaSession(station, 'none');
    this.updateState({
      status: 'error',
      errorMessage: `${reason} Retry or choose another station.`,
    });
  }

  async togglePlayPause(): Promise<void> {
    const station = this.state.currentStation;
    if (!station) return;

    if (this.state.status === 'playing') {
      this.wantsPlayback = false;
      this.clearReconnectTimer();
      this.audio.pause();
      this.updateState({ status: 'paused' });
      this.syncMediaSession(station, 'paused');
      return;
    }

    this.wantsPlayback = true;
    this.reconnectAttempts = 0;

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
