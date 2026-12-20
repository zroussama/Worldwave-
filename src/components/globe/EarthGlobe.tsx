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
  createCityLightsTexture,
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
import { CountryFlag } from '../ui/CountryFlag.tsx';
import { CountryHoverCard } from '../ui/CountryHoverCard.tsx';
import WireframeDottedGlobe from '../ui/wireframe-dotted-globe.tsx';

export interface EarthGlobeProps {
  markers: GeoStationMarker[];
  countryCounts?: Record<string, number>;
  selectedCountryCode: string | null;
  activeStationUuid: string | null;
  dayNightMode: 'realtime' | 'studio';
  viewMode?: 'dotted' | '3d';
  onSelectCountry: (countryCode: string, countryName: string) => void;
  onSelectStation: (marker: GeoStationMarker) => void;
}

interface HoverCountryInfo {
  alpha2: string;
  name: string;
}

interface GlobeSceneProps extends EarthGlobeProps {
  isSoftwareGl: boolean;
  onHoverInfo: (info: HoverCountryInfo | null) => void;
}

const _dummy = new THREE.Object3D();
const _pinPos = new THREE.Vector3();
const _normalColor = new THREE.Color('#38BDF8');
const _activeColor = new THREE.Color('#7C3AED');
const _clusterColor = new THREE.Color('#2563EB');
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
    float intensity = pow(rim, 3.0) * 0.42;
    vec3 glow = mix(vec3(0.24, 0.56, 0.96), vec3(0.36, 0.78, 0.98), clamp(rim * 0.6, 0.0, 1.0));
    gl_FragColor = vec4(glow, intensity);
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

function PulseRing({
  lat,
  lng,
  color,
  speed = 0.8,
  zoomScale = 1,
}: {
  lat: number;
  lng: number;
  color: string;
  speed?: number;
  zoomScale?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const pos = useMemo(
    () => latLngToVector3(lat, lng, 1.006 + 0.008 * zoomScale),
    [lat, lng, zoomScale],
  );
  const quat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize());
    return q;
  }, [pos]);

  useFrame(({ clock }) => {
    const m = meshRef.current;
    if (!m) return;
    const t = (clock.getElapsedTime() * speed) % 1;
    const s = (0.65 + t * 2.5) * zoomScale;
    m.scale.set(s, s, 1);
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - t) * 0.78;
  });

  return (
    <mesh ref={meshRef} position={pos} quaternion={quat}>
      <ringGeometry args={[0.015, 0.022, 24]} />
      <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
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
  const cloudsRef = useRef<THREE.Mesh | null>(null);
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

  const cityLightsMap = useMemo(() => createCityLightsTexture(markers, 1024, 512), [markers]);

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
      earthTextures.cloudMap.dispose();
      bordersGeometry.dispose();
      atmosphereMaterial.dispose();
    };
  }, [earthTextures, bordersGeometry, atmosphereMaterial]);

  useEffect(() => {
    return () => {
      cityLightsMap.dispose();
    };
  }, [cityLightsMap]);

  useEffect(() => {
    return () => {
      selectedBorderGeometry?.dispose();
    };
  }, [selectedBorderGeometry]);

  useEffect(() => {
    if (!selectedCountryCode) return;
    const feature = findCountryByAlpha2(selectedCountryCode);
    if (!feature) return;
    const [minLng, minLat, maxLng, maxLat] = feature.bbox;
    const span = Math.max(maxLng - minLng, maxLat - minLat);
    const zoomDist = span > 55 ? 2.6 : span > 22 ? 2.15 : 1.75;
    targetCameraVec.current = latLngToVector3(feature.centroidLat, feature.centroidLng, zoomDist);
  }, [selectedCountryCode]);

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

  const activeMarker = useMemo(() => {
    if (!activeStationUuid) return null;
    return markers.find((m) => m.stationuuid === activeStationUuid) ?? null;
  }, [markers, activeStationUuid]);

  const pulseHubs = useMemo(() => multiClusters.slice(0, 5), [multiClusters]);

  // Smooth zoom-proportional radio marker scale factor (smaller & crisper when zoomed close)
  const zoomScale = THREE.MathUtils.clamp((cameraDistance - 0.98) / 1.54, 0.28, 1.15);

  const singlesRef = useRef<THREE.InstancedMesh | null>(null);
  const clustersRef = useRef<THREE.InstancedMesh | null>(null);

  useEffect(() => {
    const singleAltitude = 1.006 + 0.008 * zoomScale;
    const clusterAltitude = 1.008 + 0.01 * zoomScale;

    if (singlesRef.current) {
      const mesh = singlesRef.current;
      singles.forEach((item, idx) => {
        latLngToVector3(item.lat, item.lng, singleAltitude, _pinPos);
        _dummy.position.copy(_pinPos);
        const isCurrent = item.primaryMarker.stationuuid === activeStationUuid;
        const scale = (isCurrent ? 1.85 : 1.0) * zoomScale;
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
        latLngToVector3(item.lat, item.lng, clusterAltitude, _pinPos);
        _dummy.position.copy(_pinPos);
        const baseClusterScale = 0.95 + Math.min(Math.log10(item.count + 1) * 0.48, 1.25);
        const scale = baseClusterScale * zoomScale;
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
  }, [singles, multiClusters, activeStationUuid, zoomScale]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.011;
    }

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
    if (Math.abs(dist - lastBucketDist.current) > 0.08) {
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
    onHoverInfo(country ? { alpha2: country.alpha2, name: country.name } : null);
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

      {/* Crisp bright daylight studio lighting + UTC day/night solar key */}
      <hemisphereLight
        args={[
          '#FFFFFF',
          dayNightMode === 'studio' ? '#DBEAFE' : '#334E7A',
          dayNightMode === 'studio' ? 1.25 : 0.72,
        ]}
      />
      <directionalLight
        position={solarLightPos}
        intensity={dayNightMode === 'studio' ? 1.45 : 2.35}
        color="#FFFDF8"
      />
      <directionalLight position={[-6, -3.5, -5]} intensity={0.4} color="#BFDBFE" />

      {/* Realistic Earth Sphere: deep blue oceans + natural land + subtle city lights */}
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
          emissiveMap={cityLightsMap}
          emissive="#FBBF24"
          emissiveIntensity={dayNightMode === 'realtime' ? 1.25 : 0.45}
          roughness={1}
          metalness={0.06}
          envMapIntensity={0.45}
        />
      </mesh>

      {/* Subtle drifting translucent cloud sphere */}
      <mesh ref={cloudsRef}>
        <sphereGeometry args={[1.008, 48, 48]} />
        <meshStandardMaterial
          map={earthTextures.cloudMap}
          transparent
          opacity={0.78}
          depthWrite={false}
          roughness={0.95}
        />
      </mesh>

      {/* Soft atmospheric blue Fresnel halo against bright white canvas */}
      <mesh scale={[1.09, 1.09, 1.09]} material={atmosphereMaterial}>
        <sphereGeometry args={[1, 48, 48]} />
      </mesh>

      {/* Delicate country borders */}
      <lineSegments geometry={bordersGeometry}>
        <lineBasicMaterial color="#E0F2FE" transparent opacity={0.34} />
      </lineSegments>

      {/* Selected country highlight border */}
      {selectedBorderGeometry && (
        <lineSegments geometry={selectedBorderGeometry}>
          <lineBasicMaterial color="#FFFFFF" />
        </lineSegments>
      )}

      {/* Animated radio signal rings scaled proportionally with zoom */}
      {pulseHubs.map((hub) => (
        <PulseRing key={hub.id} lat={hub.lat} lng={hub.lng} color="#38BDF8" speed={0.44} zoomScale={zoomScale} />
      ))}
      {activeMarker && (
        <PulseRing lat={activeMarker.geoLat} lng={activeMarker.geoLong} color="#7C3AED" speed={0.9} zoomScale={zoomScale} />
      )}

      {/* Individual Station Markers */}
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
        <sphereGeometry args={[0.011, 12, 12]} />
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
        <sphereGeometry args={[0.018, 14, 14]} />
        <meshBasicMaterial color="#2563EB" transparent opacity={0.92} />
      </instancedMesh>

      {/* Floating White Glass Tooltip for Hovered Pin or Cluster */}
      {hoveredCluster && (
        <Html
          position={latLngToVector3(hoveredCluster.lat, hoveredCluster.lng, 1.02 + 0.025 * zoomScale)}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/90 bg-white/94 px-3 py-1.5 text-xs shadow-[0_12px_32px_rgba(23,27,38,0.14)]">
            <CountryFlag
              code={hoveredCluster.primaryMarker.countryCode}
              label={hoveredCluster.primaryMarker.country}
              size="xs"
            />
            {hoveredCluster.isCluster ? (
              <span className="font-semibold text-blue-600 tabular-nums">
                {hoveredCluster.count} stations · Click to zoom
              </span>
            ) : (
              <div>
                <p className="font-semibold text-[#171B26]">{hoveredCluster.primaryMarker.name}</p>
                <p className="text-[11px] text-[#8490A0]">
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
        <div className="flex h-full w-full flex-col items-center justify-center rounded-[28px] border border-[#E8EDF3] bg-[#F8FAFC] p-8 text-center">
          <Globe2 className="h-8 w-8 text-blue-500" />
          <p className="mt-3 text-sm font-semibold text-[#171B26]">
            Interactive 3D view unavailable on this device
          </p>
          <p className="mt-1 max-w-sm text-xs text-[#8490A0]">
            You can continue discovering and streaming every station using the country panel beside this view.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function EarthGlobe({ viewMode = '3d', ...props }: EarthGlobeProps) {
  const [hoverCountry, setHoverCountry] = useState<HoverCountryInfo | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGl(), []);

  if (viewMode === 'dotted') {
    return (
      <GlobeErrorBoundary>
        <WireframeDottedGlobe
          markers={props.markers}
          countryCounts={props.countryCounts}
          selectedCountryCode={props.selectedCountryCode}
          activeStationUuid={props.activeStationUuid}
          dayNightMode={props.dayNightMode}
          onSelectCountry={props.onSelectCountry}
          onSelectStation={props.onSelectStation}
        />
      </GlobeErrorBoundary>
    );
  }

  if (contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-[28px] border border-[#E8EDF3] bg-[#F8FAFC] p-8 text-center">
        <Globe2 className="h-8 w-8 text-blue-500" />
        <p className="mt-3 text-sm font-semibold text-[#171B26]">3D graphics context paused</p>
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
      <div className="relative h-full w-full overflow-hidden rounded-[28px] border border-[#E8EDF3] bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#F1F6FC] shadow-[0_12px_40px_rgba(23,27,38,0.05)]">
        <Canvas
          camera={{ position: [0.25, 0.78, 2.52], fov: 42, near: 0.1, far: 45 }}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          gl={{
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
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
          <GlobeScene {...props} isSoftwareGl={isSoftwareGl} onHoverInfo={setHoverCountry} />
        </Canvas>

        {/* Quiet white glass hint or floating CountryHoverCard (solid high-opacity white over WebGL) */}
        <div className="pointer-events-none absolute left-4 top-4">
          {hoverCountry && hoverCountry.alpha2 ? (
            <CountryHoverCard
              code={hoverCountry.alpha2}
              name={hoverCountry.name}
              stationCount={props.countryCounts?.[hoverCountry.alpha2.toUpperCase()]}
            />
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/90 bg-white/88 px-3 py-1.5 text-xs font-medium text-[#8490A0] shadow-[0_4px_18px_rgba(23,27,38,0.06)]">
              <span>Drag to rotate · Scroll to zoom · Select a country or station pin</span>
            </div>
          )}
        </div>
      </div>
    </GlobeErrorBoundary>
  );
}
