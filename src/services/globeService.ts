import { feature } from 'topojson-client';
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  MultiPolygon,
  Polygon,
} from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import { NUMERIC_TO_ALPHA2 } from '../data/countryIsoMap.ts';
import { isExcludedCountry } from '../data/continents.ts';
import type { GeoStationMarker } from '../types/radio.ts';

export interface CountryGeoFeature {
  id: string;
  alpha2: string;
  name: string;
  centroidLat: number;
  centroidLng: number;
  geometry: Polygon | MultiPolygon;
  bbox: [number, number, number, number];
}

export interface MarkerCluster {
  id: string;
  isCluster: boolean;
  lat: number;
  lng: number;
  count: number;
  markers: GeoStationMarker[];
  primaryMarker: GeoStationMarker;
}

export interface LandDotPoint {
  lat: number;
  lng: number;
  alpha2: string;
}

const DEG_TO_RAD = Math.PI / 180;

export function getSubsolarLatLng(date = new Date()): { lat: number; lng: number } {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000);

  const declinationDeg = -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG_TO_RAD);
  const subsolarLng = (12 - utcHours) * 15;
  return { lat: declinationDeg, lng: subsolarLng };
}

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    if (Math.abs(xi - xj) > 180) continue;

    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygonCoords(lng: number, lat: number, coords: number[][][]): boolean {
  if (coords.length === 0 || !pointInRing(lng, lat, coords[0])) return false;
  for (let i = 1; i < coords.length; i++) {
    if (pointInRing(lng, lat, coords[i])) return false;
  }
  return true;
}

function pointInGeometry(lng: number, lat: number, geometry: Polygon | MultiPolygon): boolean {
  if (geometry.type === 'Polygon') {
    return pointInPolygonCoords(lng, lat, geometry.coordinates);
  }
  for (const poly of geometry.coordinates) {
    if (pointInPolygonCoords(lng, lat, poly)) return true;
  }
  return false;
}

function computeGeometryStats(geometry: Polygon | MultiPolygon): {
  bbox: [number, number, number, number];
  centroidLat: number;
  centroidLng: number;
} {
  let minLng = 180;
  let maxLng = -180;
  let minLat = 90;
  let maxLat = -90;
  let largestRing: number[][] = [];

  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const poly of polygons) {
    const outer = poly[0] ?? [];
    if (outer.length > largestRing.length) {
      largestRing = outer;
    }
    for (const [lng, lat] of outer) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }

  let sumLng = 0;
  let sumLat = 0;
  for (const [lng, lat] of largestRing) {
    sumLng += lng;
    sumLat += lat;
  }

  const count = largestRing.length || 1;
  return {
    bbox: [minLng, minLat, maxLng, maxLat],
    centroidLng: sumLng / count,
    centroidLat: sumLat / count,
  };
}

let cachedFeatures: CountryGeoFeature[] | null = null;

export function getWorldCountriesGeo(): CountryGeoFeature[] {
  if (cachedFeatures) return cachedFeatures;

  const topology = worldAtlas as unknown as Parameters<typeof feature>[0] & {
    objects: { countries: Parameters<typeof feature>[1] };
  };
  const geo = feature(topology, topology.objects.countries) as unknown as FeatureCollection<
    Geometry,
    GeoJsonProperties
  >;

  const result: CountryGeoFeature[] = [];

  for (const f of geo.features as Feature<Geometry, GeoJsonProperties>[]) {
    if (!f.geometry || (f.geometry.type !== 'Polygon' && f.geometry.type !== 'MultiPolygon')) {
      continue;
    }
    const rawId = String(f.id ?? '').padStart(3, '0');
    const alpha2 = NUMERIC_TO_ALPHA2[rawId] ?? '';
    const name = String(f.properties?.name ?? alpha2 ?? 'Unknown');
    if (rawId === '376' || isExcludedCountry(alpha2, name)) {
      continue;
    }
    const stats = computeGeometryStats(f.geometry);

    result.push({
      id: rawId,
      alpha2,
      name,
      geometry: f.geometry,
      ...stats,
    });
  }

  cachedFeatures = result;
  return result;
}

export function findCountryByPoint(lat: number, lng: number): CountryGeoFeature | null {
  const countries = getWorldCountriesGeo();
  for (const country of countries) {
    const [minLng, minLat, maxLng, maxLat] = country.bbox;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;
    if (pointInGeometry(lng, lat, country.geometry)) {
      return country;
    }
  }
  return null;
}

export function findCountryByAlpha2(code: string): CountryGeoFeature | null {
  const target = code.trim().toUpperCase();
  if (!target) return null;
  return getWorldCountriesGeo().find((c) => c.alpha2 === target) ?? null;
}

export function clusterGeoMarkers(
  markers: GeoStationMarker[],
  cameraDistance: number,
  selectedCountryCode?: string | null,
): MarkerCluster[] {
  const cellDegrees =
    cameraDistance > 3.1
      ? 11
      : cameraDistance > 2.4
      ? 6.5
      : cameraDistance > 1.85
      ? 3.2
      : cameraDistance > 1.45
      ? 1.4
      : 0.45;

  const filtered = selectedCountryCode
    ? markers.filter((m) => m.countryCode === selectedCountryCode)
    : markers;

  const buckets = new Map<string, GeoStationMarker[]>();

  for (const marker of filtered) {
    const latBucket = Math.floor((marker.geoLat + 90) / cellDegrees);
    const lngBucket = Math.floor((marker.geoLong + 180) / cellDegrees);
    const key = `${latBucket}:${lngBucket}`;
    const list = buckets.get(key);
    if (list) {
      list.push(marker);
    } else {
      buckets.set(key, [marker]);
    }
  }

  const clusters: MarkerCluster[] = [];
  for (const [key, list] of buckets.entries()) {
    list.sort((a, b) => b.clickCount - a.clickCount);
    let sumLat = 0;
    let sumLng = 0;
    for (const m of list) {
      sumLat += m.geoLat;
      sumLng += m.geoLong;
    }

    clusters.push({
      id: list.length === 1 ? list[0].stationuuid : `cluster:${key}`,
      isCluster: list.length > 1,
      lat: sumLat / list.length,
      lng: sumLng / list.length,
      count: list.length,
      markers: list,
      primaryMarker: list[0],
    });
  }

  return clusters;
}

const landDotsCache = new Map<number, LandDotPoint[]>();

/**
 * Generates evenly distributed geographic dots inside every real world-atlas country polygon
 * using spherical longitude spacing compensation so polar regions do not clump.
 */
export function generateLandDotPoints(latStepDeg = 2.0): LandDotPoint[] {
  const cached = landDotsCache.get(latStepDeg);
  if (cached) return cached;

  const countries = getWorldCountriesGeo();
  const dots: LandDotPoint[] = [];

  for (let lat = -84; lat <= 84; lat += latStepDeg) {
    const cosLat = Math.max(0.22, Math.cos(lat * DEG_TO_RAD));
    const lngStep = latStepDeg / cosLat;

    const bandCountries = countries.filter(
      (c) => lat >= c.bbox[1] && lat <= c.bbox[3],
    );
    if (bandCountries.length === 0) continue;

    for (let lng = -180; lng < 180; lng += lngStep) {
      for (let i = 0; i < bandCountries.length; i++) {
        const country = bandCountries[i];
        if (lng < country.bbox[0] || lng > country.bbox[2]) continue;
        if (pointInGeometry(lng, lat, country.geometry)) {
          dots.push({ lat, lng, alpha2: country.alpha2 });
          break;
        }
      }
    }
  }

  landDotsCache.set(latStepDeg, dots);
  return dots;
}

export function getCountryGeoFeatureCollection(): FeatureCollection<Polygon | MultiPolygon> {
  const countries = getWorldCountriesGeo();
  return {
    type: 'FeatureCollection',
    features: countries.map((c) => ({
      type: 'Feature',
      id: c.id,
      properties: {
        name: c.name,
        alpha2: c.alpha2,
      },
      geometry: c.geometry,
    })),
  };
}
