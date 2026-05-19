"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, Grid } from "@react-three/drei";
import * as THREE from "three";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";

/* ── Types ── */
type ViewerProps = {
  stlUrls?: Record<string, string>;
  glbUrl?: string;
  onError?: (msg: string) => void;
};

type StructureConfig = {
  color: string;
  opacity: number;
  visible: boolean;
  wireframe: boolean;
};

/* ── Default structure configs ── */
const DEFAULT_CONFIGS: Record<string, Omit<StructureConfig, "visible" | "wireframe">> = {
  liver: { color: "#a67c52", opacity: 0.88 },
  couinaud_segments: { color: "#c4956a", opacity: 0.6 },
  portal_vein: { color: "#4488ff", opacity: 0.95 },
  hepatic_veins: { color: "#66aaff", opacity: 0.95 },
  bile_ducts: { color: "#ccaa44", opacity: 0.95 },
  tumor: { color: "#ff4444", opacity: 1.0 },
};

/* ── Single STL mesh ── */
function StlMesh({
  url,
  config,
}: {
  url: string;
  config: StructureConfig;
}) {
  const rawGeometry = useLoader(STLLoader, url);
  const meshRef = useRef<THREE.Mesh>(null);

  const centeredGeometry = useMemo(() => {
    const geom = rawGeometry.clone();
    geom.computeBoundingBox();
    const center = new THREE.Vector3();
    geom.boundingBox?.getCenter(center);
    geom.translate(-center.x, -center.y, -center.z);
    return geom;
  }, [rawGeometry]);

  if (!config.visible) return null;

  return (
    <mesh ref={meshRef} geometry={centeredGeometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={config.color}
        transparent={config.opacity < 1}
        opacity={config.opacity}
        roughness={0.35}
        metalness={0.15}
        wireframe={config.wireframe}
      />
    </mesh>
  );
}

/* ── Single GLB mesh ── */
function GlbMesh({ url, visible }: { url: string; visible: boolean }) {
  const gltf = useLoader(GLTFLoader, url) as unknown as GLTF;
  if (!visible) return null;
  return (
    <primitive object={gltf.scene} />
  );
}

/* ── Screenshot helper ── */
function ScreenshotButton({ trigger, onShot }: { trigger: number; onShot: (dataUrl: string) => void }) {
  const { gl } = useThree();
  const lastTrigger = useRef(0);
  useEffect(() => {
    if (trigger > lastTrigger.current) {
      lastTrigger.current = trigger;
      const dataUrl = gl.domElement.toDataURL("image/png");
      onShot(dataUrl);
    }
  }, [trigger, gl, onShot]);
  return null;
}

/* ── Auto-rotating group ── */
function Scene({
  stlUrls,
  glbUrl,
  configs,
  autoRotate,
  showGlb,
}: {
  stlUrls: Record<string, string>;
  glbUrl?: string;
  configs: Record<string, StructureConfig>;
  autoRotate: boolean;
  showGlb: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.15;
    }
  });

  return (
    <group ref={groupRef}>
      {Object.entries(stlUrls).map(([name, url]) => (
        <Suspense key={name} fallback={null}>
          <StlMesh url={url} config={configs[name] || { color: "#888", opacity: 0.85, visible: true, wireframe: false }} />
        </Suspense>
      ))}
      {glbUrl && showGlb && (
        <Suspense fallback={null}>
          <GlbMesh url={glbUrl} visible={showGlb} />
        </Suspense>
      )}
    </group>
  );
}

/* ── Main Viewer ── */
export default function LiverViewer({ stlUrls = {}, glbUrl, onError }: ViewerProps) {
  const validUrls = useMemo(
    () => Object.fromEntries(Object.entries(stlUrls).filter(([, v]) => Boolean(v))),
    [stlUrls]
  );
  const names = useMemo(() => Object.keys(validUrls), [validUrls]);
  const hasModels = names.length > 0 || Boolean(glbUrl);

  const [loading, setLoading] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
    const [showGlb, setShowGlb] = useState(true);
  const [configs, setConfigs] = useState<Record<string, StructureConfig>>(() => {
    const init: Record<string, StructureConfig> = {};
    names.forEach((n) => {
      const def = DEFAULT_CONFIGS[n] || { color: "#888888", opacity: 0.85 };
      init[n] = { ...def, visible: true, wireframe: false };
    });
    return init;
  });

  // Update configs when new urls arrive
  const prevNamesRef = useRef<string[]>([]);
  useEffect(() => {
    if (JSON.stringify(prevNamesRef.current) !== JSON.stringify(names)) {
      prevNamesRef.current = names;
      setConfigs((prev) => {
        const next: Record<string, StructureConfig> = { ...prev };
        names.forEach((n) => {
          if (!next[n]) {
            const def = DEFAULT_CONFIGS[n] || { color: "#888888", opacity: 0.85 };
            next[n] = { ...def, visible: true, wireframe: false };
          }
        });
        return next;
      });
    }
  }, [names]);

  const toggleVisible = useCallback(
    (name: string) =>
      setConfigs((prev) => ({
        ...prev,
        [name]: { ...prev[name], visible: !prev[name]?.visible },
      })),
    []
  );

  const toggleWireframe = useCallback(
    (name: string) =>
      setConfigs((prev) => ({
        ...prev,
        [name]: { ...prev[name], wireframe: !prev[name]?.wireframe },
      })),
    []
  );

  const [screenshotTrigger, setScreenshotTrigger] = useState(0);

  const handleScreenshotCapture = useCallback((dataUrl: string) => {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `liver3d-screenshot-${Date.now()}.png`;
    a.click();
  }, []);

  const requestScreenshot = useCallback(() => {
    setScreenshotTrigger((n) => n + 1);
  }, []);

  if (!hasModels) {
    return (
      <div className="flex h-full min-h-[300px] items-center justify-center rounded-2xl border border-white/5 bg-[#0a0a0a]">
        <p className="text-sm text-[#666]">No 3D models available for this case.</p>
      </div>
    );
  }

  return (
    <div className="relative flex h-[540px] flex-col rounded-2xl border border-white/5 bg-[#0a0a0a] overflow-hidden">
      {/* ── Header / Toolbar ── */}
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c4a882]">3D Viewer</span>
          <span className="text-[10px] text-[#666]">{names.length} structures {glbUrl ? "+ GLB" : ""}</span>
        </div>
        <div className="flex items-center gap-2">
          {glbUrl && (
            <button
              onClick={() => setShowGlb((v) => !v)}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                showGlb ? "bg-[#c4a882]/20 text-[#c4a882]" : "bg-white/5 text-[#888] hover:bg-white/10"
              }`}
            >
              GLB
            </button>
          )}
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
              autoRotate ? "bg-[#c4a882]/20 text-[#c4a882]" : "bg-white/5 text-[#888] hover:bg-white/10"
            }`}
          >
            {autoRotate ? "Stop" : "Rotate"}
          </button>
          <button
            onClick={() => setShowGrid((v) => !v)}
            className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
              showGrid ? "bg-[#c4a882]/20 text-[#c4a882]" : "bg-white/5 text-[#888] hover:bg-white/10"
            }`}
          >
            Grid
          </button>
          <button
            onClick={requestScreenshot}
            className="rounded-md bg-white/5 px-2 py-1 text-[10px] font-medium text-[#888] transition-colors hover:bg-white/10"
          >
            Screenshot
          </button>
        </div>
      </div>

      {/* ── Canvas ── */}
      <div className="flex-1 relative">
        <Canvas
          shadows
          camera={{ position: [0, 0, 200], fov: 45 }}
          onCreated={() => setLoading(false)}
          gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        >
          <color attach="background" args={["#0a0a0a"]} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow />
          <directionalLight position={[-10, -5, -5]} intensity={0.3} />
          <pointLight position={[0, 20, 0]} intensity={0.5} />

          {showGrid && (
            <Grid
              position={[0, -80, 0]}
              args={[300, 300]}
              cellSize={10}
              cellThickness={0.5}
              cellColor="#333"
              sectionSize={50}
              sectionThickness={1}
              sectionColor="#444"
              fadeDistance={400}
              fadeStrength={1}
              infiniteGrid
            />
          )}

          <Suspense fallback={null}>
            <Scene stlUrls={validUrls} glbUrl={glbUrl} configs={configs} autoRotate={autoRotate} showGlb={showGlb} />
            <Environment preset="city" />
            <ScreenshotButton trigger={screenshotTrigger} onShot={handleScreenshotCapture} />
          </Suspense>

          <OrbitControls
            autoRotate={false}
            enablePan
            enableZoom
            enableRotate
            minDistance={50}
            maxDistance={500}
          />
        </Canvas>
      </div>

      {/* ── Structure Toggles ── */}
      <div className="flex flex-col gap-1.5 border-t border-white/5 px-4 py-2">
        <span className="text-[9px] uppercase tracking-wider text-[#555]">Structures</span>
        <div className="flex flex-wrap gap-2">
          {names.map((name) => (
            <div
              key={name}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-all cursor-pointer select-none ${
                configs[name]?.visible
                  ? "border-white/10 bg-white/5"
                  : "border-white/5 bg-transparent opacity-50"
              }`}
              onClick={() => toggleVisible(name)}
              title={`${configs[name]?.wireframe ? "Wireframe on" : ""}`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  background: configs[name]?.color || "#888",
                  opacity: configs[name]?.visible ? 1 : 0.3,
                }}
              />
              <span className="text-[10px] capitalize text-[#aaa]">{name.replace(/_/g, " ")}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleWireframe(name);
                }}
                className={`ml-0.5 rounded px-1 text-[8px] font-mono transition-colors ${
                  configs[name]?.wireframe ? "text-[#c4a882]" : "text-[#444] hover:text-[#777]"
                }`}
                title="Toggle wireframe"
              >
                WF
              </button>
            </div>
          ))}
        </div>
      </div>

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0a0a0a]/80 z-10">
          <div className="flex items-center gap-2 text-xs text-[#666]">
            <div className="h-3 w-3 animate-spin rounded-full border border-white/20 border-t-[#c4a882]" />
            Loading viewer…
          </div>
        </div>
      )}
    </div>
  );
}
