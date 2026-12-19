export interface RadioBrowserStationRaw {
  changeuuid: string;
  stationuuid: string;
  serveruuid: string | null;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  iso_3166_2: string | null;
  state: string;
  language: string;
  languagecodes: string;
  votes: number;
  lastchangetime_iso8601: string | null;
  codec: string;
  bitrate: number;
  hls: number;
  lastcheckok: number;
  lastchecktime_iso8601: string | null;
  lastcheckoktime_iso8601: string | null;
  clicktimestamp_iso8601: string | null;
  clickcount: number;
  clicktrend: number;
  ssl_error: number;
  geo_lat: number | null;
  geo_long: number | null;
  has_extended_info: boolean;
}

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

export interface StationSearchParams {
  name?: string;
  country?: string;
  countrycode?: string;
  language?: string;
  tag?: string;
  order?: 'clickcount' | 'votes' | 'name' | 'bitrate' | 'clicktrend' | 'lastcheckoktime';
  reverse?: boolean;
  offset?: number;
  limit?: number;
  hidebroken?: boolean;
  has_geo_info?: boolean;
}
