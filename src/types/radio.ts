export interface Station {
  stationuuid: string;
  name: string;
  url: string;
  urlResolved: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countryCode: string;
  state: string;
  language: string;
  votes: number;
  codec: string;
  bitrate: number;
  isHls: boolean;
  isOnline: boolean;
  sslError: boolean;
  lastCheckOkTime: string | null;
  clickCount: number;
  clickTrend: number;
  geoLat: number | null;
  geoLong: number | null;
  hasCoordinates: boolean;
}

export interface GeoStationMarker {
  stationuuid: string;
  name: string;
  country: string;
  countryCode: string;
  tags: string[];
  favicon: string;
  codec: string;
  bitrate: number;
  isHls: boolean;
  isOnline: boolean;
  urlResolved: string;
  url: string;
  clickCount: number;
  geoLat: number;
  geoLong: number;
}

export interface CountrySummary {
  name: string;
  iso3166_1: string;
  stationCount: number;
}

export interface LanguageSummary {
  name: string;
  iso639: string;
  stationCount: number;
}

export interface TagSummary {
  name: string;
  stationCount: number;
}

export interface HistoryEntry {
  station: Station;
  playedAt: string;
}

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface PlayerState {
  currentStation: Station | null;
  queue: Station[];
  queueIndex: number;
  status: PlayerStatus;
  errorMessage: string | null;
  usingRelay: boolean;
  volume: number;
  muted: boolean;
}
