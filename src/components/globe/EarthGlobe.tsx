import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Globe2 } from 'lucide-react';
import {
  buildCountryBordersGeometry,
  clusterGeoMarkers,
  createEarthTextures,
  detectSoftwareWebGl,
  findCountryByAlpha2,
  findCountryByPoint,
  getSolarDirection,
  getWorldCountriesGeo,
  latLngToVector3,
  vector3ToLatLng,
  type CountryGeoFeature,
  type MarkerCluster,
} from '../../services/globeService.ts';
import type { GeoStationMarker } from '../../types/radio.ts';

interface EarthGlobeProps {
  markers: GeoStationMarker[];
  selectedCountryCode: string | null;
  activeStationUuid: string | null;
  dayNightMode: 'realtime' | 'studio';
  onSelectCountry: (countryCode: string, countryName: string) => void;
  onSelectStation: (marker: GeoStationMarker) => void;
}

interface GlobeSceneProps extends EarthGlobeProps {
  isSoftwareGl: boolean;
  onHoverInfo: (info: string | null) => void;
}

// Reusable scratch objects to prevent per-frame GC allocations
const _dummy = new THREE.Object3D();
const _pinPos = new THREE.Vector3();
const _normalColor = new THREE.Color('#2563EB');
const _activeColor = new THREE.Color('#0F172A');
const _clusterColor = new THREE.Color('#1D4ED8');
const _origin = new THREE.Vector3(0, 0, 0);

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
    float intensity = pow(rim, 3.2) * 0.42;
    gl_FragColor = vec4(0.38, 0.62, 0.98, intensity);
  }
`;

function GlobeEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    return () => {
      scene.environment = null;
      envRT.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function GlobeScene({
  markers,
  selectedCountryCode,
  activeStationUuid,
  dayNightMode,
  isSoftwareGl,
  onSelectCountry,
  onSelectStation,
  onHoverInfo,
}: GlobeSceneProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const targetCameraVec = useRef<THREE.Vector3 | null>(null);
  const lastMoveCheck = useRef(0);
  const lastBucketDist = useRef(2.65);

  const [cameraDistance, setCameraDistance] = useState(2.65);
  const [hoveredCluster, setHoveredCluster] = useState<MarkerCluster | null>(null);

  const earthTextures = useMemo(() => {
    const maxAniso = isSoftwareGl ? 1 : Math.min(gl.capabilities.getMaxAnisotropy(), 8);
    return createEarthTextures(2048, 1024, maxAniso);
  }, [gl, isSoftwareGl]);

  const worldFeatures = useMemo(() => getWorldCountriesGeo(), []);
  const bordersGeometry = useMemo(
    () => buildCountryBordersGeometry(worldFeatures, 1.0025),
    [worldFeatures],
  );

  const selectedBorderGeometry = useMemo(() => {
    if (!selectedCountryCode) return null;
    const match = findCountryByAlpha2(selectedCountryCode);
    if (!match) return null;
    return buildCountryBordersGeometry([match], 1.006);
  }, [selectedCountryCode]);

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        blending: THREE.NormalBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      earthTextures.colorMap.dispose();
      earthTextures.roughnessMap.dispose();
      bordersGeometry.dispose();
      atmosphereMaterial.dispose();
    };
  }, [earthTextures, bordersGeometry, atmosphereMaterial]);

  useEffect(() => {
    return () => {
      selectedBorderGeometry?.dispose();
    };
  }, [selectedBorderGeometry]);

  // Smooth camera transition to selected country
  useEffect(() => {
    if (!selectedCountryCode) return;
    const feature = findCountryByAlpha2(selectedCountryCode);
    if (!feature) return;
    const [minLng, minLat, maxLng, maxLat] = feature.bbox;
    const span = Math.max(maxLng - minLng, maxLat - minLat);
    const zoomDist = span > 55 ? 2.6 : span > 22 ? 2.15 : 1.75;
    targetCameraVec.current = latLngToVector3(feature.centroidLat, feature.centroidLng, zoomDist);
  }, [selectedCountryCode]);

  // Cancel scripted camera fly-to when user manually interacts
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleStart = () => {
      targetCameraVec.current = null;
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, []);

  const clusters = useMemo(
    () => clusterGeoMarkers(markers, cameraDistance, selectedCountryCode),
    [markers, cameraDistance, selectedCountryCode],
  );

  const { singles, multiClusters } = useMemo(() => {
    const s: MarkerCluster[] = [];
    const m: MarkerCluster[] = [];
    for (const c of clusters) {
      if (c.isCluster) m.push(c);
      else s.push(c);
    }
    return { singles: s, multiClusters: m };
  }, [clusters]);

  const singlesRef = useRef<THREE.InstancedMesh | null>(null);
  const clustersRef = useRef<THREE.InstancedMesh | null>(null);

  useEffect(() => {
    if (singlesRef.current) {
      const mesh = singlesRef.current;
      singles.forEach((item, idx) => {
        latLngToVector3(item.lat, item.lng, 1.014, _pinPos);
        _dummy.position.copy(_pinPos);
        const isCurrent = item.primaryMarker.stationuuid === activeStationUuid;
        const scale = isCurrent ? 1.85 : 1.0;
        _dummy.scale.set(scale, scale, scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(idx, _dummy.matrix);
        mesh.setColorAt(idx, isCurrent ? _activeColor : _normalColor);
      });
      mesh.count = singles.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }

    if (clustersRef.current) {
      const mesh = clustersRef.current;
      multiClusters.forEach((item, idx) => {
        latLngToVector3(item.lat, item.lng, 1.018, _pinPos);
        _dummy.position.copy(_pinPos);
        const scale = 1.15 + Math.min(item.count / 120, 1.35);
        _dummy.scale.set(scale, scale, scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(idx, _dummy.matrix);
        mesh.setColorAt(idx, _clusterColor);
      });
      mesh.count = multiClusters.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [singles, multiClusters, activeStationUuid]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const target = targetCameraVec.current;
    if (target) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, target.x, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, target.y, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, target.z, 4.5, delta);
      camera.lookAt(_origin);
      controlsRef.current?.update();
      if (camera.position.distanceTo(target) < 0.02) {
        targetCameraVec.current = null;
      }
    }

    const dist = camera.position.length();
    if (Math.abs(dist - lastBucketDist.current) > 0.16) {
      lastBucketDist.current = dist;
      setCameraDistance(dist);
    }
  });

  const solarLightPos = useMemo<[number, number, number]>(() => {
    if (dayNightMode === 'studio') return [4.5, 3.2, 5.2];
    const dir = getSolarDirection().multiplyScalar(8);
    return [dir.x, dir.y, dir.z];
  }, [dayNightMode]);

  const handleSpherePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
    targetCameraVec.current = null;
  };

  const handleSphereClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (pointerDownPos.current) {
      const dx = e.clientX - pointerDownPos.current.x;
      const dy = e.clientY - pointerDownPos.current.y;
      if (Math.hypot(dx, dy) > 6) return;
    }

    const { lat, lng } = vector3ToLatLng(e.point);
    const country: CountryGeoFeature | null = findCountryByPoint(lat, lng);
    if (country && country.alpha2) {
      onSelectCountry(country.alpha2, country.name);
    }
  };

  const handleSphereMove = (e: ThreeEvent<PointerEvent>) => {
    const now = performance.now();
    if (now - lastMoveCheck.current < 45) return;
    lastMoveCheck.current = now;
    const { lat, lng } = vector3ToLatLng(e.point);
    const country = findCountryByPoint(lat, lng);
    onHoverInfo(country ? country.name : null);
  };

  const handleSingleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const item = singles[e.instanceId];
    if (item) {
      onSelectStation(item.primaryMarker);
    }
  };

  const handleClusterClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const cluster = multiClusters[e.instanceId];
    if (!cluster) return;
    const nextDist = Math.max(1.38, camera.position.length() * 0.65);
    targetCameraVec.current = latLngToVector3(cluster.lat, cluster.lng, nextDist);
  };

  return (
    <>
      <GlobeEnvironment />

      {/* Warm/cool balanced studio lighting + UTC day/night solar key */}
      <hemisphereLight
        args={[
          dayNightMode === 'studio' ? '#FFFFFF' : '#E0ECFF',
          dayNightMode === 'studio' ? '#DCE6F2' : '#4A6182',
          dayNightMode === 'studio' ? 1.25 : 0.72,
        ]}
      />
      <directionalLight
        position={solarLightPos}
        intensity={dayNightMode === 'studio' ? 1.1 : 2.1}
        color={dayNightMode === 'studio' ? '#FFFBF4' : '#FFF7EA'}
      />
      <directionalLight position={[-6, -3.5, -5]} intensity={0.35} color="#BFDBFE" />

      {/* Earth Sphere */}
      <mesh
        onPointerDown={handleSpherePointerDown}
        onClick={handleSphereClick}
        onPointerMove={handleSphereMove}
        onPointerOut={() => onHoverInfo(null)}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          map={earthTextures.colorMap}
          roughnessMap={earthTextures.roughnessMap}
          roughness={1}
          metalness={0.04}
          envMapIntensity={0.45}
        />
      </mesh>

      {/* Atmospheric Fresnel Halo */}
      <mesh scale={[1.075, 1.075, 1.075]} material={atmosphereMaterial}>
        <sphereGeometry args={[1, 48, 48]} />
      </mesh>

      {/* Global Country Boundaries */}
      <lineSegments geometry={bordersGeometry}>
        <lineBasicMaterial color="#94A3B8" transparent opacity={0.55} />
      </lineSegments>

      {/* Highlighted Selected Country Border */}
      {selectedBorderGeometry && (
        <lineSegments geometry={selectedBorderGeometry}>
          <lineBasicMaterial color="#2563EB" />
        </lineSegments>
      )}

      {/* Individual Geocoded Station Markers */}
      <instancedMesh
        ref={singlesRef}
        args={[undefined, undefined, Math.max(singles.length, 1)]}
        frustumCulled={false}
        onClick={handleSingleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          if (e.instanceId !== undefined && singles[e.instanceId]) {
            setHoveredCluster(singles[e.instanceId]);
          }
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          setHoveredCluster(null);
        }}
      >
        <sphereGeometry args={[0.013, 12, 12]} />
        <meshBasicMaterial />
      </instancedMesh>

      {/* Clustered Station Pins */}
      <instancedMesh
        ref={clustersRef}
        args={[undefined, undefined, Math.max(multiClusters.length, 1)]}
        frustumCulled={false}
        onClick={handleClusterClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          if (e.instanceId !== undefined && multiClusters[e.instanceId]) {
            setHoveredCluster(multiClusters[e.instanceId]);
          }
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          setHoveredCluster(null);
        }}
      >
        <sphereGeometry args={[0.02, 14, 14]} />
        <meshBasicMaterial color="#1D4ED8" transparent opacity={0.9} />
      </instancedMesh>

      {/* Floating Tooltip for Hovered Pin or Cluster */}
      {hoveredCluster && (
        <Html
          position={latLngToVector3(hoveredCluster.lat, hoveredCluster.lng, 1.05)}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-lg">
            {hoveredCluster.isCluster ? (
              <span className="font-semibold text-blue-600 tabular-nums">
                {hoveredCluster.count} stations · Click to zoom
              </span>
            ) : (
              <div>
                <p className="font-semibold text-slate-900">{hoveredCluster.primaryMarker.name}</p>
                <p className="text-[11px] text-slate-500">
                  {hoveredCluster.primaryMarker.country} · Click to play
                </p>
              </div>
            )}
          </div>
        </Html>
      )}

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.07}
        rotateSpeed={0.65}
        zoomSpeed={0.8}
        minDistance={1.28}
        maxDistance={4.3}
      />
    </>
  );
}

class GlobeErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 p-8 text-center">
          <Globe2 className="h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Interactive 3D view unavailable on this device
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            You can continue discovering and streaming every station using the country search panel beside this view.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function EarthGlobe(props: EarthGlobeProps) {
  const [hoverCountry, setHoverCountry] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGl(), []);

  if (contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 p-8 text-center">
        <Globe2 className="h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-semibold text-slate-900">3D graphics context paused</p>
        <button
          type="button"
          onClick={() => setContextLost(false)}
          className="mt-4 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Reload globe
        </button>
      </div>
    );
  }

  return (
    <GlobeErrorBoundary>
      <div className="relative h-full w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
        <Canvas
          camera={{ position: [0.25, 0.78, 2.52], fov: 42, near: 0.1, far: 30 }}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <color attach="background" args={['#F4F7FB']} />
          <GlobeScene {...props} isSoftwareGl={isSoftwareGl} onHoverInfo={setHoverCountry} />
        </Canvas>

        {/* Minimal solid overlay label (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute left-4 top-4">
          <div className="rounded-lg border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
            {hoverCountry ? (
              <span>
                <span className="text-slate-400">Hovering </span>
                <strong className="font-semibold text-slate-900">{hoverCountry}</strong>
              </span>
            ) : (
              <span>Drag to rotate · Scroll to zoom · Select a country or station pin</span>
            )}
          </div>
        </div>
      </div>
    </GlobeErrorBoundary>
  );
}
