import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  clusterGeoMarkers,
  findCountryByAlpha2,
  findCountryByPoint,
  generateLandDotPoints,
  getCountryGeoFeatureCollection,
  getSubsolarLatLng,
  getWorldCountriesGeo,
  type CountryGeoFeature,
  type MarkerCluster,
} from '../../services/globeService.ts';
import type { GeoStationMarker } from '../../types/radio.ts';
import { CountryFlag } from './CountryFlag.tsx';
import { CountryHoverCard } from './CountryHoverCard.tsx';

export interface WireframeDottedGlobeProps {
  markers?: GeoStationMarker[];
  countryCounts?: Record<string, number>;
  selectedCountryCode?: string | null;
  activeStationUuid?: string | null;
  dayNightMode?: 'realtime' | 'studio';
  onSelectCountry?: (countryCode: string, countryName: string) => void;
  onSelectStation?: (marker: GeoStationMarker) => void;
  className?: string;
}

interface HoverCountryInfo {
  alpha2: string;
  name: string;
}

interface TooltipState {
  x: number;
  y: number;
  kind: 'country' | 'station' | 'cluster';
  countryCode?: string;
  countryName?: string;
  stationName?: string;
  clusterCount?: number;
}

interface ProjectedCluster extends MarkerCluster {
  x: number;
  y: number;
}

const DEG_TO_RAD = Math.PI / 180;

function sphericalCosine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  return Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(dLng);
}

export default function WireframeDottedGlobe({
  markers = [],
  countryCounts = {},
  selectedCountryCode = null,
  activeStationUuid = null,
  dayNightMode = 'realtime',
  onSelectCountry,
  onSelectStation,
  className = '',
}: WireframeDottedGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hoveredCountry, setHoveredCountry] = useState<HoverCountryInfo | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const propsRef = useRef({
    markers,
    countryCounts,
    selectedCountryCode,
    activeStationUuid,
    dayNightMode,
    onSelectCountry,
    onSelectStation,
  });

  useEffect(() => {
    propsRef.current = {
      markers,
      countryCounts,
      selectedCountryCode,
      activeStationUuid,
      dayNightMode,
      onSelectCountry,
      onSelectStation,
    };
  }, [markers, countryCounts, selectedCountryCode, activeStationUuid, dayNightMode, onSelectCountry, onSelectStation]);

  const countriesGeo = useMemo(() => getWorldCountriesGeo(), []);
  const countriesCollection = useMemo(() => getCountryGeoFeatureCollection(), []);
  const landDots = useMemo(() => generateLandDotPoints(2.05), []);
  const graticuleData = useMemo(() => d3.geoGraticule().step([20, 20])(), []);

  const rotationRef = useRef<[number, number, number]>([-10, -24, 0]);
  const targetRotationRef = useRef<[number, number, number] | null>(null);
  const scaleMultiplierRef = useRef(1);
  const targetScaleMultiplierRef = useRef<number | null>(null);
  const autoRotateRef = useRef(true);
  const idleResumeTimerRef = useRef<number | null>(null);
  const hoveredCountryRef = useRef<HoverCountryInfo | null>(null);
  const hoveredClusterIdRef = useRef<string | null>(null);
  const projectedClustersRef = useRef<ProjectedCluster[]>([]);
  const baseRadiusRef = useRef(220);
  const dimsRef = useRef({ width: 800, height: 600 });
  const triggerRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!selectedCountryCode) return;
    const match = findCountryByAlpha2(selectedCountryCode);
    if (!match) return;
    targetRotationRef.current = [-match.centroidLng, -match.centroidLat, 0];
    const [minLng, minLat, maxLng, maxLat] = match.bbox;
    const span = Math.max(maxLng - minLng, maxLat - minLat);
    targetScaleMultiplierRef.current = span > 55 ? 1.15 : span > 22 ? 1.48 : 1.9;
    autoRotateRef.current = false;
    if (idleResumeTimerRef.current !== null) {
      window.clearTimeout(idleResumeTimerRef.current);
    }
    triggerRenderRef.current?.();
  }, [selectedCountryCode]);

  useEffect(() => {
    if (!activeStationUuid || markers.length === 0) return;
    const found = markers.find((m) => m.stationuuid === activeStationUuid);
    if (!found) return;
    targetRotationRef.current = [-found.geoLong, -found.geoLat, 0];
    autoRotateRef.current = false;
    triggerRenderRef.current?.();
  }, [activeStationUuid, markers]);

  useEffect(() => {
    triggerRenderRef.current?.();
  }, [markers, selectedCountryCode, activeStationUuid, dayNightMode]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const projection = d3.geoOrthographic().clipAngle(90);
    const path = d3.geoPath().projection(projection).context(ctx);

    let lastClusterCalcScale = -1;
    let lastClusterCalcCountry: string | null = null;
    let lastClusterCalcMarkersLen = -1;
    let cachedClusters: MarkerCluster[] = [];

    let lastWidth = 0;
    let lastHeight = 0;
    let lastDpr = 0;
    let resizeRafId: number | null = null;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.max(280, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (width === lastWidth && height === lastHeight && dpr === lastDpr) {
        return false;
      }

      lastWidth = width;
      lastHeight = height;
      lastDpr = dpr;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dimsRef.current = { width, height };
      baseRadiusRef.current = Math.min(width, height) * 0.42;
      return true;
    };

    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId !== null) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = null;
        if (resizeCanvas()) {
          render(performance.now());
        }
      });
    });
    resizeObserver.observe(container);

    const countryByCode = new Map<string, CountryGeoFeature>();
    for (const c of countriesGeo) {
      if (c.alpha2) countryByCode.set(c.alpha2, c);
    }

    const getClustersForCurrentZoom = (
      currentMarkers: GeoStationMarker[],
      scaleMult: number,
      countryFilter: string | null,
    ): MarkerCluster[] => {
      const approxDist = 3.05 / Math.max(0.7, scaleMult);
      if (
        Math.abs(scaleMult - lastClusterCalcScale) < 0.08 &&
        countryFilter === lastClusterCalcCountry &&
        currentMarkers.length === lastClusterCalcMarkersLen
      ) {
        return cachedClusters;
      }
      lastClusterCalcScale = scaleMult;
      lastClusterCalcCountry = countryFilter;
      lastClusterCalcMarkersLen = currentMarkers.length;
      cachedClusters = clusterGeoMarkers(currentMarkers, approxDist, countryFilter);
      return cachedClusters;
    };

    const scheduleAutoRotateResume = (delayMs = 5500) => {
      if (idleResumeTimerRef.current !== null) {
        window.clearTimeout(idleResumeTimerRef.current);
      }
      idleResumeTimerRef.current = window.setTimeout(() => {
        if (!propsRef.current.selectedCountryCode && !propsRef.current.activeStationUuid) {
          autoRotateRef.current = true;
        }
      }, delayMs);
    };

    const render = (nowMs: number) => {
      const { width, height } = dimsRef.current;
      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = baseRadiusRef.current;
      const currentScale = baseRadius * scaleMultiplierRef.current;
      const scaleFactor = scaleMultiplierRef.current;
      const isNightMode = propsRef.current.dayNightMode === 'realtime';
      const sun = getSubsolarLatLng();

      projection
        .scale(currentScale)
        .translate([cx, cy])
        .rotate(rotationRef.current);

      const centerLng = -rotationRef.current[0];
      const centerLat = -rotationRef.current[1];

      ctx.clearRect(0, 0, width, height);

      // Soft contact shadow below floating globe on pearl-white backdrop
      const shadowGrad = ctx.createRadialGradient(
        cx,
        cy + currentScale * 1.04,
        currentScale * 0.08,
        cx,
        cy + currentScale * 1.04,
        currentScale * 0.72,
      );
      shadowGrad.addColorStop(0, 'rgba(23, 27, 38, 0.11)');
      shadowGrad.addColorStop(0.55, 'rgba(37, 99, 235, 0.05)');
      shadowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.translate(cx, cy + currentScale * 1.04);
      ctx.scale(1, 0.18);
      ctx.translate(-cx, -(cy + currentScale * 1.04));
      ctx.beginPath();
      ctx.arc(cx, cy + currentScale * 1.04, currentScale * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = shadowGrad;
      ctx.fill();
      ctx.restore();

      // Delicate atmospheric blue halo contrasting against white
      const haloGrad = ctx.createRadialGradient(
        cx,
        cy,
        currentScale * 0.92,
        cx,
        cy,
        currentScale * 1.24,
      );
      haloGrad.addColorStop(0, 'rgba(59, 130, 246, 0.20)');
      haloGrad.addColorStop(0.45, 'rgba(6, 182, 212, 0.09)');
      haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.beginPath();
      ctx.arc(cx, cy, currentScale * 1.24, 0, Math.PI * 2);
      ctx.fillStyle = haloGrad;
      ctx.fill();

      // Globe sphere base: luminous pearl-white studio or rich oceanic sapphire in Day/Night mode
      ctx.beginPath();
      ctx.arc(cx, cy, currentScale, 0, Math.PI * 2);
      const sphereGrad = ctx.createRadialGradient(
        cx - currentScale * 0.3,
        cy - currentScale * 0.32,
        currentScale * 0.06,
        cx,
        cy,
        currentScale,
      );
      if (isNightMode) {
        sphereGrad.addColorStop(0, '#1e5799');
        sphereGrad.addColorStop(0.62, '#103466');
        sphereGrad.addColorStop(1, '#091f42');
      } else {
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.65, '#f2f7fd');
        sphereGrad.addColorStop(1, '#dfeafa');
      }
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, currentScale, 0, Math.PI * 2);
      ctx.clip();

      // Delicate latitude/longitude wireframe graticule
      ctx.beginPath();
      path(graticuleData);
      ctx.strokeStyle = isNightMode
        ? 'rgba(224, 242, 254, 0.14)'
        : 'rgba(100, 116, 139, 0.14)';
      ctx.lineWidth = Math.max(0.55, 0.7 * Math.min(scaleFactor, 1.3));
      ctx.stroke();

      // Subtle solar lighting sheen when UTC Day/Night mode is active
      if (isNightMode) {
        const sunProjected = projection([sun.lng, sun.lat]);
        const sunFacing = sphericalCosine(sun.lat, sun.lng, centerLat, centerLng);
        if (sunProjected || sunFacing > -0.8) {
          const sx = sunProjected ? sunProjected[0] : cx + Math.sin((sun.lng - centerLng) * DEG_TO_RAD) * currentScale;
          const sy = sunProjected ? sunProjected[1] : cy - Math.sin((sun.lat - centerLat) * DEG_TO_RAD) * currentScale;
          const dayGlow = ctx.createRadialGradient(sx, sy, currentScale * 0.08, sx, sy, currentScale * 1.12);
          dayGlow.addColorStop(0, 'rgba(186, 230, 253, 0.30)');
          dayGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.10)');
          dayGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = dayGlow;
          ctx.fillRect(cx - currentScale, cy - currentScale, currentScale * 2, currentScale * 2);
        }
      }

      // Soft continent silhouettes for instant geographic recognition
      ctx.beginPath();
      path(countriesCollection);
      ctx.fillStyle = isNightMode
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(37, 99, 235, 0.04)';
      ctx.fill();

      const selectedCode = propsRef.current.selectedCountryCode;
      const hoverInfo = hoveredCountryRef.current;

      if (hoverInfo?.alpha2 && hoverInfo.alpha2 !== selectedCode) {
        const feat = countryByCode.get(hoverInfo.alpha2);
        if (feat) {
          ctx.beginPath();
          path({ type: 'Feature', properties: {}, geometry: feat.geometry });
          ctx.fillStyle = isNightMode
            ? 'rgba(56, 189, 248, 0.24)'
            : 'rgba(37, 99, 235, 0.12)';
          ctx.fill();
        }
      }

      if (selectedCode) {
        const feat = countryByCode.get(selectedCode);
        if (feat) {
          ctx.beginPath();
          path({ type: 'Feature', properties: {}, geometry: feat.geometry });
          ctx.fillStyle = isNightMode
            ? 'rgba(96, 165, 250, 0.34)'
            : 'rgba(37, 99, 235, 0.18)';
          ctx.fill();
        }
      }

      // Halftone land dots
      const baseDotR = Math.max(0.95, Math.min(2.05, 1.32 * Math.pow(scaleFactor, 0.55)));
      const dayBucket = new Path2D();
      const nightBucket = new Path2D();
      const hoverDotBucket = new Path2D();
      const selectedDotBucket = new Path2D();

      for (let i = 0; i < landDots.length; i++) {
        const dot = landDots[i];
        const visCos = sphericalCosine(dot.lat, dot.lng, centerLat, centerLng);
        if (visCos < 0.015) continue;

        const pt = projection([dot.lng, dot.lat]);
        if (!pt) continue;

        if (selectedCode && dot.alpha2 === selectedCode) {
          selectedDotBucket.moveTo(pt[0] + baseDotR * 1.18, pt[1]);
          selectedDotBucket.arc(pt[0], pt[1], baseDotR * 1.18, 0, Math.PI * 2);
          continue;
        }

        if (hoverInfo?.alpha2 && dot.alpha2 === hoverInfo.alpha2) {
          hoverDotBucket.moveTo(pt[0] + baseDotR * 1.15, pt[1]);
          hoverDotBucket.arc(pt[0], pt[1], baseDotR * 1.15, 0, Math.PI * 2);
          continue;
        }

        if (isNightMode) {
          const sunCos = sphericalCosine(dot.lat, dot.lng, sun.lat, sun.lng);
          if (sunCos > 0.08) {
            dayBucket.moveTo(pt[0] + baseDotR, pt[1]);
            dayBucket.arc(pt[0], pt[1], baseDotR, 0, Math.PI * 2);
          } else {
            nightBucket.moveTo(pt[0] + baseDotR * 0.85, pt[1]);
            nightBucket.arc(pt[0], pt[1], baseDotR * 0.85, 0, Math.PI * 2);
          }
        } else {
          dayBucket.moveTo(pt[0] + baseDotR, pt[1]);
          dayBucket.arc(pt[0], pt[1], baseDotR, 0, Math.PI * 2);
        }
      }

      if (isNightMode) {
        ctx.fillStyle = 'rgba(240, 249, 255, 0.90)';
        ctx.fill(dayBucket);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.56)';
        ctx.fill(nightBucket);
      } else {
        ctx.fillStyle = 'rgba(23, 27, 38, 0.34)';
        ctx.fill(dayBucket);
      }

      if (hoverInfo?.alpha2) {
        ctx.fillStyle = isNightMode ? '#67e8f9' : '#2563eb';
        ctx.fill(hoverDotBucket);
      }

      if (selectedCode) {
        ctx.fillStyle = isNightMode ? '#ffffff' : '#1d4ed8';
        ctx.fill(selectedDotBucket);
      }

      // Delicate country borders
      ctx.beginPath();
      path(countriesCollection);
      ctx.strokeStyle = isNightMode
        ? 'rgba(224, 242, 254, 0.34)'
        : 'rgba(100, 116, 139, 0.30)';
      ctx.lineWidth = Math.max(0.55, 0.72 * Math.min(scaleFactor, 1.35));
      ctx.stroke();

      if (hoverInfo?.alpha2 && hoverInfo.alpha2 !== selectedCode) {
        const feat = countryByCode.get(hoverInfo.alpha2);
        if (feat) {
          ctx.beginPath();
          path({ type: 'Feature', properties: {}, geometry: feat.geometry });
          ctx.strokeStyle = isNightMode ? '#67e8f9' : '#2563eb';
          ctx.lineWidth = 1.45;
          ctx.stroke();
        }
      }

      if (selectedCode) {
        const feat = countryByCode.get(selectedCode);
        if (feat) {
          ctx.beginPath();
          path({ type: 'Feature', properties: {}, geometry: feat.geometry });
          ctx.strokeStyle = isNightMode ? '#ffffff' : '#1d4ed8';
          ctx.lineWidth = 1.9;
          ctx.stroke();
        }
      }

      // Live Radio Station Markers & Clusters
      const currentMarkers = propsRef.current.markers;
      const activeUuid = propsRef.current.activeStationUuid;
      const clusters = getClustersForCurrentZoom(
        currentMarkers,
        scaleMultiplierRef.current,
        selectedCode,
      );

      const projectedList: ProjectedCluster[] = [];
      const pulseTime = nowMs * 0.001;
      const ambientCount = prefersReducedMotion ? 0 : Math.min(clusters.length, 8);

      for (let i = 0; i < clusters.length; i++) {
        const cluster = clusters[i];
        const visCos = sphericalCosine(cluster.lat, cluster.lng, centerLat, centerLng);
        if (visCos < 0.04) continue;

        const pt = projection([cluster.lng, cluster.lat]);
        if (!pt) continue;

        projectedList.push({ ...cluster, x: pt[0], y: pt[1] });

        const isActive =
          Boolean(activeUuid) &&
          (cluster.primaryMarker.stationuuid === activeUuid ||
            cluster.markers.some((m) => m.stationuuid === activeUuid));
        const isHovered = hoveredClusterIdRef.current === cluster.id;

        const propScale = Math.max(0.68, Math.min(1.38, Math.pow(scaleFactor, 0.35)));

        if (!prefersReducedMotion && (isActive || i < ambientCount)) {
          const speed = isActive ? 0.88 : 0.42;
          const phase = (pulseTime * speed + i * 0.37) % 1;
          const maxRipple = (isActive ? 24 : 14) * propScale;
          const ringR = 3.0 * propScale + phase * maxRipple;
          const alpha = (1 - phase) * (isActive ? 0.78 : 0.42);

          ctx.beginPath();
          ctx.arc(pt[0], pt[1], ringR, 0, Math.PI * 2);
          ctx.strokeStyle = isActive
            ? `rgba(37, 99, 235, ${alpha.toFixed(3)})`
            : isNightMode
            ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
            : `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isActive ? 1.8 : 1.05;
          ctx.stroke();

          if (isActive) {
            const phase2 = (phase + 0.5) % 1;
            const ringR2 = 3.0 * propScale + phase2 * maxRipple;
            const alpha2 = (1 - phase2) * 0.5;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], ringR2, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(124, 58, 237, ${alpha2.toFixed(3)})`;
            ctx.lineWidth = 1.35;
            ctx.stroke();
          }
        }

        if (cluster.isCluster) {
          const bubbleR = Math.min(12.5, (4.8 + Math.log10(cluster.count + 1) * 2.9) * propScale);
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], isHovered ? bubbleR + 1.8 : bubbleR, 0, Math.PI * 2);
          ctx.fillStyle = isActive ? '#7c3aed' : '#2563eb';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          if (bubbleR >= 6.8 || isHovered) {
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 9px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(cluster.count > 99 ? '99+' : String(cluster.count), pt[0], pt[1] + 0.5);
          }
        } else {
          const dotSize = (isActive ? 5.0 : isHovered ? 4.2 : 2.7) * propScale;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], dotSize, 0, Math.PI * 2);
          ctx.fillStyle = isActive ? '#7c3aed' : isNightMode ? '#38bdf8' : '#2563eb';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = isActive ? 2.0 : 1.0;
          ctx.stroke();
        }
      }

      projectedClustersRef.current = projectedList;

      // Delicate sphere rim
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, currentScale, 0, Math.PI * 2);
      ctx.strokeStyle = isNightMode
        ? 'rgba(125, 211, 252, 0.5)'
        : 'rgba(37, 99, 235, 0.18)';
      ctx.lineWidth = 1.35;
      ctx.stroke();
    };

    triggerRenderRef.current = () => render(performance.now());

    const hitTest = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const list = projectedClustersRef.current;
      let bestCluster: ProjectedCluster | null = null;
      let bestDist = 14;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        const hitRadius = item.isCluster ? 14 : 11;
        const d = Math.hypot(x - item.x, y - item.y);
        if (d < Math.min(hitRadius, bestDist)) {
          bestDist = d;
          bestCluster = item;
        }
      }

      if (bestCluster) {
        return { x, y, cluster: bestCluster, country: null as CountryGeoFeature | null };
      }

      const { width, height } = dimsRef.current;
      const r = baseRadiusRef.current * scaleMultiplierRef.current;
      if (Math.hypot(x - width / 2, y - height / 2) > r) {
        return { x, y, cluster: null as ProjectedCluster | null, country: null as CountryGeoFeature | null };
      }

      const geo = projection.invert?.([x, y]);
      if (!geo || !Number.isFinite(geo[0]) || !Number.isFinite(geo[1])) {
        return { x, y, cluster: null as ProjectedCluster | null, country: null as CountryGeoFeature | null };
      }

      const country = findCountryByPoint(geo[1], geo[0]);
      return { x, y, cluster: null as ProjectedCluster | null, country };
    };

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMoved = 0;
    let dragStartRot: [number, number, number] = [0, 0, 0];
    let pinchStartDist: number | null = null;
    let pinchStartScale = 1;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      canvas.setPointerCapture(e.pointerId);
      isDragging = true;
      autoRotateRef.current = false;
      targetRotationRef.current = null;
      targetScaleMultiplierRef.current = null;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMoved = 0;
      dragStartRot = [...rotationRef.current] as [number, number, number];
      canvas.style.cursor = 'grabbing';
      if (idleResumeTimerRef.current !== null) {
        window.clearTimeout(idleResumeTimerRef.current);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMoved = Math.max(dragMoved, Math.hypot(dx, dy));
        const sensitivity = 0.34 / Math.max(0.75, scaleMultiplierRef.current * 0.85);
        rotationRef.current = [
          dragStartRot[0] + dx * sensitivity,
          Math.max(-80, Math.min(80, dragStartRot[1] - dy * sensitivity)),
          0,
        ];
        setTooltip(null);
        render(performance.now());
        return;
      }

      if (e.pointerType !== 'mouse') return;

      const hit = hitTest(e.clientX, e.clientY);
      if (hit.cluster) {
        hoveredClusterIdRef.current = hit.cluster.id;
        hoveredCountryRef.current = null;
        setHoveredCountry(null);
        canvas.style.cursor = 'pointer';
        setTooltip(
          hit.cluster.isCluster
            ? {
                x: hit.x,
                y: hit.y,
                kind: 'cluster',
                clusterCount: hit.cluster.count,
                countryCode: hit.cluster.primaryMarker.countryCode,
                countryName: hit.cluster.primaryMarker.country,
              }
            : {
                x: hit.x,
                y: hit.y,
                kind: 'station',
                stationName: hit.cluster.primaryMarker.name,
                countryCode: hit.cluster.primaryMarker.countryCode,
                countryName: hit.cluster.primaryMarker.country,
              },
        );
      } else if (hit.country) {
        hoveredClusterIdRef.current = null;
        const info = { alpha2: hit.country.alpha2, name: hit.country.name };
        hoveredCountryRef.current = info;
        setHoveredCountry(info);
        canvas.style.cursor = 'pointer';
        setTooltip({
          x: hit.x,
          y: hit.y,
          kind: 'country',
          countryCode: hit.country.alpha2,
          countryName: hit.country.name,
        });
      } else {
        hoveredClusterIdRef.current = null;
        hoveredCountryRef.current = null;
        setHoveredCountry(null);
        setTooltip(null);
        canvas.style.cursor = 'grab';
      }
      render(performance.now());
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Already released
      }
      canvas.style.cursor = 'grab';

      if (dragMoved < 6) {
        const hit = hitTest(e.clientX, e.clientY);
        if (hit.cluster) {
          if (hit.cluster.isCluster) {
            targetRotationRef.current = [-hit.cluster.lng, -hit.cluster.lat, 0];
            targetScaleMultiplierRef.current = Math.min(3.2, scaleMultiplierRef.current * 1.48);
          } else {
            propsRef.current.onSelectStation?.(hit.cluster.primaryMarker);
          }
        } else if (hit.country && hit.country.alpha2) {
          targetRotationRef.current = [-hit.country.centroidLng, -hit.country.centroidLat, 0];
          propsRef.current.onSelectCountry?.(hit.country.alpha2, hit.country.name);
        }
      } else {
        scheduleAutoRotateResume();
      }
    };

    const handlePointerLeave = () => {
      if (!isDragging) {
        hoveredCountryRef.current = null;
        hoveredClusterIdRef.current = null;
        setHoveredCountry(null);
        setTooltip(null);
        render(performance.now());
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetScaleMultiplierRef.current = null;
      const factor = e.deltaY > 0 ? 0.91 : 1.1;
      scaleMultiplierRef.current = Math.max(0.72, Math.min(3.4, scaleMultiplierRef.current * factor));
      render(performance.now());
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isDragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartScale = scaleMultiplierRef.current;
        targetScaleMultiplierRef.current = null;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist !== null) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = dist / Math.max(1, pinchStartDist);
        scaleMultiplierRef.current = Math.max(0.72, Math.min(3.4, pinchStartScale * ratio));
        render(performance.now());
      }
    };

    const handleTouchEnd = () => {
      pinchStartDist = null;
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: true });

    let lastTime = performance.now();
    const timer = d3.timer((elapsed) => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetRot = targetRotationRef.current;
      if (targetRot) {
        const cur = rotationRef.current;
        let dLng = targetRot[0] - cur[0];
        while (dLng > 180) dLng -= 360;
        while (dLng < -180) dLng += 360;
        const dLat = targetRot[1] - cur[1];
        const k = 1 - Math.exp(-5.5 * dt);
        rotationRef.current = [cur[0] + dLng * k, cur[1] + dLat * k, 0];
        if (Math.hypot(dLng, dLat) < 0.25) {
          rotationRef.current = [targetRot[0], targetRot[1], 0];
          targetRotationRef.current = null;
        }
      } else if (autoRotateRef.current && !isDragging && !prefersReducedMotion) {
        rotationRef.current = [rotationRef.current[0] + dt * 4.6, rotationRef.current[1], 0];
      }

      const targetScale = targetScaleMultiplierRef.current;
      if (targetScale !== null) {
        const diff = targetScale - scaleMultiplierRef.current;
        scaleMultiplierRef.current += diff * (1 - Math.exp(-6.0 * dt));
        if (Math.abs(diff) < 0.008) {
          scaleMultiplierRef.current = targetScale;
          targetScaleMultiplierRef.current = null;
        }
      }

      render(elapsed + 1);
    });

    return () => {
      timer.stop();
      resizeObserver.disconnect();
      if (resizeRafId !== null) {
        window.cancelAnimationFrame(resizeRafId);
      }
      if (idleResumeTimerRef.current !== null) {
        window.clearTimeout(idleResumeTimerRef.current);
      }
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [countriesGeo, countriesCollection, landDots, graticuleData]);

  const width = dimsRef.current.width || 700;
  const height = dimsRef.current.height || 580;

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full select-none overflow-hidden rounded-[28px] border border-[#E8EDF3] bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#F1F6FC] shadow-[0_12px_40px_rgba(23,27,38,0.05)] ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        style={{ cursor: 'grab' }}
        aria-label="Interactive dotted world globe displaying live radio stations"
      />

      {/* Quiet white glass interaction hint */}
      <div className="pointer-events-none absolute left-4 top-4">
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/90 bg-white/88 px-3 py-1.5 text-xs font-medium text-[#8490A0] shadow-[0_4px_18px_rgba(23,27,38,0.06)]">
          {hoveredCountry ? (
            <>
              <CountryFlag code={hoveredCountry.alpha2} label={hoveredCountry.name} size="sm" />
              <span className="font-semibold text-[#171B26]">{hoveredCountry.name}</span>
            </>
          ) : (
            <span>Drag to rotate · Scroll or pinch to zoom · Click any country</span>
          )}
        </div>
      </div>

      {/* Floating white glass CountryHoverCard / Station Tooltip */}
      {tooltip && tooltip.kind === 'country' && tooltip.countryCode && tooltip.countryName && (
        <div
          className="pointer-events-none absolute z-20 transition-transform duration-75"
          style={{
            left: Math.min(Math.max(tooltip.x - 122, 14), Math.max(14, width - 258)),
            top: tooltip.y > 215 ? tooltip.y - 196 : Math.min(tooltip.y + 18, Math.max(14, height - 190)),
          }}
        >
          <CountryHoverCard
            code={tooltip.countryCode}
            name={tooltip.countryName}
            stationCount={countryCounts[tooltip.countryCode.toUpperCase()]}
          />
        </div>
      )}

      {tooltip && tooltip.kind !== 'country' && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-xl border border-white/90 bg-white/92 px-3 py-2 text-xs shadow-[0_12px_32px_rgba(23,27,38,0.12)]"
          style={{
            left: Math.min(Math.max(tooltip.x, 96), Math.max(96, width - 96)),
            top: Math.max(tooltip.y, 56),
          }}
        >
          {tooltip.kind === 'cluster' ? (
            <div className="flex items-center gap-2">
              {tooltip.countryCode && <CountryFlag code={tooltip.countryCode} size="xs" />}
              <span className="font-semibold text-blue-600 tabular-nums">
                {tooltip.clusterCount} stations · Click to zoom
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              {tooltip.countryCode && <CountryFlag code={tooltip.countryCode} size="xs" />}
              <div>
                <p className="font-semibold text-[#171B26]">{tooltip.stationName}</p>
                <p className="text-[11px] text-[#8490A0]">
                  {tooltip.countryName} · Click to play
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
