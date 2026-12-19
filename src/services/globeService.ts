import * as THREE from 'three';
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

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function latLngToVector3(lat: number, lng: number, radius = 1, out?: THREE.Vector3): THREE.Vector3 {
  const phi = (90 - lat) * DEG_TO_RAD;
  const theta = (lng + 180) * DEG_TO_RAD;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  if (out) return out.set(x, y, z);
  return new THREE.Vector3(x, y, z);
}

export function vector3ToLatLng(vec: THREE.Vector3): { lat: number; lng: number } {
  const invLen = 1 / (vec.length() || 1);
  const ny = Math.min(1, Math.max(-1, vec.y * invLen));
  const lat = 90 - Math.acos(ny) * RAD_TO_DEG;
  const theta = Math.atan2(vec.z * invLen, -vec.x * invLen);
  let lng = theta * RAD_TO_DEG - 180;
  if (lng < -180) lng += 360;
  if (lng > 180) lng -= 360;
  return { lat, lng };
}

export function getSolarDirection(date = new Date()): THREE.Vector3 {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000);

  const declinationDeg = -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG_TO_RAD);
  const subsolarLng = (12 - utcHours) * 15;
  return latLngToVector3(declinationDeg, subsolarLng, 1).normalize();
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

function drawPolygonRing(ctx: CanvasRenderingContext2D, ring: number[][], width: number, height: number) {
  for (let i = 0; i < ring.length; i++) {
    const [lng, lat] = ring[i];
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      const prevLng = ring[i - 1][0];
      if (Math.abs(lng - prevLng) > 180) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
  }
}

/**
 * Generates aligned equirectangular albedo + roughness maps directly from world-atlas GeoJSON
 * so oceans exhibit subtle specular sheen while continents read as crisp matte porcelain white.
 */
export function createEarthTextures(
  width = 2048,
  height = 1024,
  maxAnisotropy = 4,
): { colorMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const countries = getWorldCountriesGeo();

  // 1. Albedo / Color Map
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  if (ctx) {
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
    oceanGrad.addColorStop(0, '#D4E4F7');
    oceanGrad.addColorStop(0.28, '#E1ECF8');
    oceanGrad.addColorStop(0.5, '#E7F0FA');
    oceanGrad.addColorStop(0.72, '#E1ECF8');
    oceanGrad.addColorStop(1, '#D4E4F7');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle latitude/longitude graticule
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.12)';
    ctx.lineWidth = 1;
    for (let lng = -150; lng <= 150; lng += 30) {
      const x = ((lng + 180) / 360) * width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const y = ((90 - lat) / 180) * height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Crisp continents with subtle cool rim shadow
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#C2D1E5';
    ctx.lineWidth = 1.25;

    for (const country of countries) {
      const polygons =
        country.geometry.type === 'Polygon'
          ? [country.geometry.coordinates]
          : country.geometry.coordinates;

      for (const poly of polygons) {
        ctx.beginPath();
        drawPolygonRing(ctx, poly[0], width, height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // 2. Roughness Map (linear space: oceans ~0.42 glossy, land ~0.9 matte)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = Math.floor(width / 2);
  roughCanvas.height = Math.floor(height / 2);
  const rCtx = roughCanvas.getContext('2d');
  if (rCtx) {
    const rw = roughCanvas.width;
    const rh = roughCanvas.height;
    rCtx.fillStyle = 'rgb(108, 108, 108)'; // ~0.42 ocean roughness
    rCtx.fillRect(0, 0, rw, rh);
    rCtx.fillStyle = 'rgb(232, 232, 232)'; // ~0.91 land matte roughness

    for (const country of countries) {
      const polygons =
        country.geometry.type === 'Polygon'
          ? [country.geometry.coordinates]
          : country.geometry.coordinates;

      for (const poly of polygons) {
        rCtx.beginPath();
        drawPolygonRing(rCtx, poly[0], rw, rh);
        rCtx.closePath();
        rCtx.fill();
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;
  colorMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return { colorMap, roughnessMap };
}

export function buildCountryBordersGeometry(
  features: CountryGeoFeature[],
  radius = 1.0025,
): THREE.BufferGeometry {
  const positions: number[] = [];

  const appendRing = (ring: number[][]) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const [lngA, latA] = ring[i];
      const [lngB, latB] = ring[i + 1];
      if (Math.abs(lngA - lngB) > 180) continue;

      const a = latLngToVector3(latA, lngA, radius);
      const b = latLngToVector3(latB, lngB, radius);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  };

  for (const country of features) {
    const polygons =
      country.geometry.type === 'Polygon'
        ? [country.geometry.coordinates]
        : country.geometry.coordinates;

    for (const poly of polygons) {
      for (const ring of poly) {
        appendRing(ring);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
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

export function detectSoftwareWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}
