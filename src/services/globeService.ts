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

export function getSubsolarLatLng(date = new Date()): { lat: number; lng: number } {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000);

  const declinationDeg = -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG_TO_RAD);
  const subsolarLng = (12 - utcHours) * 15;
  return { lat: declinationDeg, lng: subsolarLng };
}

export function getSolarDirection(date = new Date()): THREE.Vector3 {
  const { lat, lng } = getSubsolarLatLng(date);
  return latLngToVector3(lat, lng, 1).normalize();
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
 * Generates aligned equirectangular midnight Earth maps directly from world-atlas GeoJSON:
 * - Deep sapphire ocean bathymetry + recognizable midnight continents
 * - Roughness map (glossy oceans, matte landmasses)
 * - Soft translucent cloud swirl texture
 */
export function createEarthTextures(
  width = 2048,
  height = 1024,
  maxAnisotropy = 4,
): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
} {
  const countries = getWorldCountriesGeo();

  // 1. Realistic Earth Albedo / Color Map (deep blue oceans + natural continent colors)
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  if (ctx) {
    // Rich deep sapphire-to-cerulean ocean gradient with bathymetric depth feel
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
    oceanGrad.addColorStop(0, '#10315f');
    oceanGrad.addColorStop(0.18, '#14447e');
    oceanGrad.addColorStop(0.45, '#19589a');
    oceanGrad.addColorStop(0.55, '#1a5ca0');
    oceanGrad.addColorStop(0.82, '#14447e');
    oceanGrad.addColorStop(1, '#10315f');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle specular equatorial sunlight sheen in oceans
    const eqGlow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      24,
      width * 0.5,
      height * 0.48,
      width * 0.52,
    );
    eqGlow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    eqGlow.addColorStop(0.5, 'rgba(37, 99, 235, 0.08)');
    eqGlow.addColorStop(1, 'rgba(15, 38, 78, 0)');
    ctx.fillStyle = eqGlow;
    ctx.fillRect(0, 0, width, height);

    // Ultra-delicate latitude/longitude graticule
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.12)';
    ctx.lineWidth = 0.85;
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

    // Coastal shallow-water halo
    ctx.save();
    ctx.shadowColor = 'rgba(56, 189, 248, 0.5)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#3b82a6';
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
      }
    }
    ctx.restore();

    // Natural biome-inspired continent colors based on latitude & longitude
    for (const country of countries) {
      const polygons =
        country.geometry.type === 'Polygon'
          ? [country.geometry.coordinates]
          : country.geometry.coordinates;
      const absLat = Math.abs(country.centroidLat);
      let fill = '#6fa278'; // temperate natural green
      if (absLat >= 66) {
        fill = '#e9f0f7'; // polar ice / snow
      } else if (absLat >= 54) {
        fill = '#7d9e89'; // boreal muted sage-slate
      } else if (absLat >= 17 && absLat <= 34 && country.centroidLng > -20 && country.centroidLng < 62) {
        fill = '#cfb991'; // Sahara / Arabian warm sand
      } else if (absLat >= 19 && absLat <= 33 && country.centroidLng > 112 && country.centroidLng < 148) {
        fill = '#c9ae88'; // Australian outback ochre
      } else if (absLat < 16) {
        fill = '#4f8a64'; // lush equatorial forest
      } else if (absLat >= 34 && absLat <= 48) {
        fill = '#7aa47a'; // temperate plains
      }

      ctx.fillStyle = fill;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 0.8;
      for (const poly of polygons) {
        ctx.beginPath();
        drawPolygonRing(ctx, poly[0], width, height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // 2. Roughness Map (linear space: oceans ~0.34 glossy, land ~0.86 matte)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = Math.floor(width / 2);
  roughCanvas.height = Math.floor(height / 2);
  const rCtx = roughCanvas.getContext('2d');
  if (rCtx) {
    const rw = roughCanvas.width;
    const rh = roughCanvas.height;
    rCtx.fillStyle = 'rgb(88, 88, 88)';
    rCtx.fillRect(0, 0, rw, rh);
    rCtx.fillStyle = 'rgb(220, 220, 220)';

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

  // 3. Soft procedural cloud wisps (deterministic pseudo-random swirls)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cCtx = cloudCanvas.getContext('2d');
  if (cCtx) {
    cCtx.clearRect(0, 0, 1024, 512);
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 160; i++) {
      const x = rand() * 1024;
      const y = 36 + rand() * 440;
      const rx = 26 + rand() * 88;
      const ry = 6 + rand() * 20;
      const alpha = 0.025 + rand() * 0.055;
      const grad = cCtx.createRadialGradient(x, y, 2, x, y, rx);
      grad.addColorStop(0, `rgba(219, 234, 254, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(191, 219, 254, ${(alpha * 0.5).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(191, 219, 254, 0)');

      cCtx.save();
      cCtx.translate(x, y);
      cCtx.scale(1, ry / rx);
      cCtx.rotate((rand() - 0.5) * 0.35);
      cCtx.beginPath();
      cCtx.arc(0, 0, rx, 0, Math.PI * 2);
      cCtx.fillStyle = grad;
      cCtx.fill();
      cCtx.restore();
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;
  colorMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.needsUpdate = true;

  return { colorMap, roughnessMap, cloudMap };
}

/**
 * Generates an illuminated city-lights emissive map derived directly from real geocoded
 * Radio-Browser station coordinates so lights reflect genuine global broadcast hubs.
 */
export function createCityLightsTexture(
  markers: GeoStationMarker[],
  width = 1024,
  height = 512,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      if (isExcludedCountry(m.countryCode, m.country)) continue;
      const x = ((m.geoLong + 180) / 360) * width;
      const y = ((90 - m.geoLat) / 180) * height;
      const r = 3.2;

      const grad = ctx.createRadialGradient(x, y, 0.2, x, y, r);
      grad.addColorStop(0, 'rgba(255, 224, 150, 0.38)');
      grad.addColorStop(0.35, 'rgba(251, 191, 36, 0.14)');
      grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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

export interface LandDotPoint {
  lat: number;
  lng: number;
  alpha2: string;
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

    // Pre-filter countries whose bbox spans this latitude band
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

