"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { ArrowUpRight } from "lucide-react";
import {
  CONSTELLATION_EDGES,
  CONSTELLATION_NODES,
  type ConstellationNodeData,
} from "./constellationData";

function createSeededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  phase: number;
  color: string;
}

function buildParticleSeeds(count: number): ParticleSeed[] {
  const rand = createSeededRandom(42719);
  const palette = ["#246B50", "#2E8563", "#2E8563", "#C8D98A", "#D77B58"];
  const seeds: ParticleSeed[] = [];

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 1.8 + rand() * 3.2;

    seeds.push({
      x: radius * Math.sin(phi) * Math.cos(theta) * 1.25,
      y: radius * Math.sin(phi) * Math.sin(theta) * 0.85,
      z: radius * Math.cos(phi) * 0.8,
      scale: 0.65 + rand() * 0.9,
      speed: 0.25 + rand() * 0.35,
      phase: rand() * Math.PI * 2,
      color: palette[Math.floor(rand() * palette.length)] ?? "#2E8563",
    });
  }

  return seeds;
}

function AmbientParticles({
  count,
  animate,
}: {
  count: number;
  animate: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const seeds = useMemo(() => buildParticleSeeds(count), [count]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const color = new THREE.Color();
    seeds.forEach((seed, idx) => {
      dummy.position.set(seed.x, seed.y, seed.z);
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      color.set(seed.color);
      mesh.setColorAt(idx, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seeds, dummy]);

  useFrame((state) => {
    if (!animate || !meshRef.current) return;
    const t = state.clock.getElapsedTime();
    const mesh = meshRef.current;

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      if (!seed) continue;
      dummy.position.set(
        seed.x + Math.sin(t * seed.speed + seed.phase) * 0.04,
        seed.y + Math.cos(t * seed.speed * 0.9 + seed.phase) * 0.05,
        seed.z
      );
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.022, 0]} />
      <meshBasicMaterial transparent opacity={0.62} />
    </instancedMesh>
  );
}

function createLabelTexture(
  label: string,
  accentColor: string
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 88;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Measure label text cleanly to size pill around text
  ctx.font = "600 26px Inter, system-ui, -apple-system, sans-serif";
  const textWidth = ctx.measureText(label).width;
  const pillWidth = Math.min(368, Math.max(150, textWidth + 76));
  const pillHeight = 56;
  const x = (canvas.width - pillWidth) / 2;
  const y = (canvas.height - pillHeight) / 2;
  const r = pillHeight / 2;

  // Pill background
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + pillWidth, y, x + pillWidth, y + pillHeight, r);
  ctx.arcTo(x + pillWidth, y + pillHeight, x, y + pillHeight, r);
  ctx.arcTo(x, y + pillHeight, x, y, r);
  ctx.arcTo(x, y, x + pillWidth, y, r);
  ctx.closePath();
  ctx.fillStyle = "rgba(16, 20, 15, 0.92)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(244, 243, 238, 0.24)";
  ctx.stroke();

  // Colored accent dot
  ctx.beginPath();
  ctx.arc(x + 28, canvas.height / 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Crisp text
  ctx.fillStyle = "#F4F3EE";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(label, x + 46, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

function ConstellationNodeMesh({
  node,
  selected,
  hovered,
  animate,
  index,
  onHover,
  onSelect,
}: {
  node: ConstellationNodeData;
  selected: boolean;
  hovered: boolean;
  animate: boolean;
  index: number;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const showLabel = node.isCore || selected || hovered;

  const labelTexture = useMemo(
    () => createLabelTexture(node.label, node.color),
    [node.label, node.color]
  );

  useEffect(() => {
    return () => {
      labelTexture?.dispose();
    };
  }, [labelTexture]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const targetScale = hovered ? 1.24 : selected ? 1.15 : 1;
    const nextScale = THREE.MathUtils.lerp(
      group.scale.x,
      targetScale,
      Math.min(1, delta * 8)
    );
    group.scale.setScalar(nextScale);

    if (animate && !node.isCore) {
      const t = state.clock.getElapsedTime();
      group.position.y =
        node.position[1] + Math.sin(t * 0.65 + index * 0.9) * 0.06;
    } else {
      group.position.y = node.position[1];
    }
  });

  return (
    <group
      ref={groupRef}
      position={[node.position[0], node.position[1], node.position[2]]}
    >
      {/* Subtle Outer Orbital Halo */}
      <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
        <ringGeometry args={[node.radius * 1.45, node.radius * 1.56, 36]} />
        <meshBasicMaterial
          color={node.color}
          transparent
          opacity={selected || hovered || node.isCore ? 0.55 : 0.22}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main Node Sphere */}
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onHover(node.id);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "auto";
          onHover(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id);
        }}
      >
        <icosahedronGeometry args={[node.radius, 2]} />
        <meshStandardMaterial
          color={node.color}
          emissive={node.color}
          emissiveIntensity={selected || hovered ? 0.48 : node.isCore ? 0.3 : 0.16}
          roughness={0.35}
          metalness={0.15}
        />
      </mesh>

      {/* Pure WebGL Sprite Label (avoids ReactDOM portal/unmount races) */}
      {labelTexture && (
        <sprite
          visible={showLabel}
          position={[0, node.radius + 0.32, 0]}
          scale={[1.55, 0.355, 1]}
        >
          <spriteMaterial
            map={labelTexture}
            transparent
            depthTest={false}
          />
        </sprite>
      )}
    </group>
  );
}

function OrbitalTelemetryRings({ animate }: { animate: boolean }) {
  const outerRingRef = useRef<THREE.Mesh | null>(null);
  const innerRingRef = useRef<THREE.Mesh | null>(null);

  useFrame((_, delta) => {
    if (!animate) return;
    const dt = Math.min(delta, 0.05);
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * 0.16;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= dt * 0.24;
      innerRingRef.current.rotation.x += dt * 0.08;
    }
  });

  return (
    <group position={[0, 0.05, 0]}>
      <mesh ref={outerRingRef} rotation={[Math.PI / 2.3, 0.18, 0]}>
        <torusGeometry args={[1.95, 0.008, 12, 96]} />
        <meshBasicMaterial color="#2E8563" transparent opacity={0.28} />
      </mesh>
      <mesh ref={innerRingRef} rotation={[-Math.PI / 3.2, 0.45, 0]}>
        <torusGeometry args={[1.32, 0.006, 10, 72]} />
        <meshBasicMaterial color="#C8D98A" transparent opacity={0.22} />
      </mesh>
    </group>
  );
}

function ConstellationRig({
  selectedId,
  hoveredId,
  animate,
  particleCount,
  onHover,
  onSelect,
}: {
  selectedId: string;
  hoveredId: string | null;
  animate: boolean;
  particleCount: number;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const rigRef = useRef<THREE.Group | null>(null);
  const baseYawRef = useRef(0);

  const nodeMap = useMemo(
    () => new Map(CONSTELLATION_NODES.map((n) => [n.id, n])),
    []
  );

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig || !animate) return;

    const dt = Math.min(delta, 0.05);
    baseYawRef.current += dt * 0.045;

    const targetYaw = baseYawRef.current + state.pointer.x * 0.18;
    const targetPitch = -state.pointer.y * 0.11;

    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, targetYaw, dt * 3);
    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, targetPitch, dt * 3);
  });

  const activeFocusId = hoveredId ?? selectedId;

  return (
    <group ref={rigRef}>
      <AmbientParticles count={particleCount} animate={animate} />
      <OrbitalTelemetryRings animate={animate} />

      {/* Connecting Constellation Lines */}
      {CONSTELLATION_EDGES.map(([fromId, toId]) => {
        const from = nodeMap.get(fromId);
        const to = nodeMap.get(toId);
        if (!from || !to) return null;

        const highlighted =
          activeFocusId === fromId || activeFocusId === toId;

        return (
          <Line
            key={`${fromId}-${toId}`}
            points={[from.position, to.position]}
            color={highlighted ? "#C8D98A" : "#2E8563"}
            lineWidth={highlighted ? 1.4 : 0.85}
            transparent
            opacity={highlighted ? 0.62 : 0.24}
          />
        );
      })}

      {/* Module Nodes */}
      {CONSTELLATION_NODES.map((node, idx) => (
        <ConstellationNodeMesh
          key={node.id}
          node={node}
          selected={selectedId === node.id}
          hovered={hoveredId === node.id}
          animate={animate}
          index={idx}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

function ConstellationStaticSvg({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const coords: Record<string, [number, number]> = {
    goal: [240, 175],
    skills: [95, 90],
    learning: [115, 255],
    roadmap: [255, 62],
    projects: [380, 108],
    portfolio: [392, 240],
    opportunities: [275, 288],
    agent: [188, 222],
  };

  return (
    <svg
      viewBox="0 0 480 350"
      className="h-full w-full select-none"
      role="img"
      aria-label="CareerOS interactive constellation diagram"
    >
      {CONSTELLATION_EDGES.map(([a, b]) => {
        const p1 = coords[a];
        const p2 = coords[b];
        if (!p1 || !p2) return null;
        const active = selectedId === a || selectedId === b;
        return (
          <line
            key={`${a}-${b}`}
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke={active ? "#C8D98A" : "#2E8563"}
            strokeOpacity={active ? 0.65 : 0.28}
            strokeWidth={active ? 1.5 : 1}
          />
        );
      })}

      {CONSTELLATION_NODES.map((node) => {
        const pt = coords[node.id];
        if (!pt) return null;
        const active = selectedId === node.id;
        return (
          <g
            key={node.id}
            onClick={() => onSelect(node.id)}
            className="cursor-pointer"
          >
            <circle
              cx={pt[0]}
              cy={pt[1]}
              r={node.isCore ? 24 : 16}
              fill="none"
              stroke={node.color}
              strokeOpacity={active ? 0.75 : 0.3}
              strokeWidth={1}
            />
            <circle
              cx={pt[0]}
              cy={pt[1]}
              r={node.isCore ? 12 : 7}
              fill={node.color}
            />
            <text
              x={pt[0]}
              y={pt[1] - (node.isCore ? 20 : 14)}
              textAnchor="middle"
              fill="#F7F6F2"
              fontSize="10"
              fontWeight={active || node.isCore ? "600" : "400"}
            >
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl")
    );
  } catch {
    return false;
  }
}

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeMobileWidth(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function getMobileWidthSnapshot() {
  return window.innerWidth < 768;
}

export function HeroConstellation() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglCleanupRef = useRef<(() => void) | null>(null);
  const [selectedId, setSelectedId] = useState<string>("goal");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [webglOk] = useState(() => detectWebGL());
  const [webglLost, setWebglLost] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const isMobile = useSyncExternalStore(
    subscribeMobileWidth,
    getMobileWidthSnapshot,
    () => false
  );

  useEffect(() => {
    const el = containerRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setIsVisible(entry.isIntersecting);
        },
        { threshold: 0.08 }
      );
      observer.observe(el);
    }

    return () => {
      observer?.disconnect();
      webglCleanupRef.current?.();
      webglCleanupRef.current = null;
      document.body.style.cursor = "auto";
    };
  }, []);

  const activeNode =
    CONSTELLATION_NODES.find((n) => n.id === (hoveredId ?? selectedId)) ??
    CONSTELLATION_NODES[0]!;

  const shouldAnimate = isVisible && !reducedMotion && !webglLost;
  const showCanvas = webglOk && !webglLost;

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative h-[340px] sm:h-[430px] lg:h-[470px] w-full overflow-hidden rounded-2xl border border-[#F7F6F2]/14 bg-[#0D110D] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)]">
        {/* Radial spatial atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 42%, rgba(36,107,80,0.22) 0%, rgba(13,17,13,0.92) 68%)",
          }}
        />

        {/* Top HUD Status Bar */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between rounded-lg border border-[#F7F6F2]/10 bg-[#0A0D0A]/75 px-3 py-1.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3CA37C]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B6B9B0]">
              Spatial Career Graph
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-wider text-[#C8D98A]">
            {CONSTELLATION_NODES.length} NODES · ACTIVE: {activeNode.label.toUpperCase()}
          </span>
        </div>

        {/* Precision HUD Corner Ticks */}
        <span aria-hidden="true" className="pointer-events-none absolute top-2 left-2 h-2.5 w-2.5 border-t border-l border-[#C8D98A]/35" />
        <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2 h-2.5 w-2.5 border-t border-r border-[#C8D98A]/35" />

        {showCanvas ? (
          <Canvas
            dpr={[1, isMobile ? 1.5 : 2]}
            frameloop={shouldAnimate ? "always" : "demand"}
            camera={{ position: [0, 0.25, 5.2], fov: 44 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
              const dom = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setWebglLost(true);
              };
              dom.addEventListener("webglcontextlost", onLost, false);
              webglCleanupRef.current = () => {
                dom.removeEventListener("webglcontextlost", onLost, false);
              };
            }}
            onPointerMissed={() => setSelectedId("goal")}
          >
            <ambientLight intensity={0.7} />
            <pointLight position={[4, 5, 5]} intensity={1.1} color="#F7F6F2" />
            <pointLight position={[-4, -3, 3]} intensity={0.5} color="#C8D98A" />
            <ConstellationRig
              selectedId={selectedId}
              hoveredId={hoveredId}
              animate={shouldAnimate}
              particleCount={isMobile ? 80 : 185}
              onHover={setHoveredId}
              onSelect={setSelectedId}
            />
          </Canvas>
        ) : (
          <ConstellationStaticSvg
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}

        {/* Selected Node Overlay Card — Accessible HTML */}
        <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4 rounded-xl border border-[#F7F6F2]/12 bg-[#0E110E]/88 p-3.5 sm:p-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeNode.color }}
              />
              <span className="text-xs font-semibold tracking-wide text-[#F7F6F2]">
                {activeNode.label}
              </span>
              <span className="text-xs text-[#9EA397]">
                · {activeNode.tagline}
              </span>
            </div>

            <Link
              href={activeNode.route}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C8D98A] hover:underline"
            >
              Open module
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#B6B9B0]">
            {activeNode.description}
          </p>
        </div>
      </div>

      {/* Keyboard-Accessible Aligned 4x2 Constellation Node Dock */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        role="group"
        aria-label="CareerOS constellation nodes"
      >
        {CONSTELLATION_NODES.map((node) => {
          const active = selectedId === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedId(node.id)}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`min-h-[34px] flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8D98A] ${
                active
                  ? "border-[#C8D98A]/65 bg-[#246B50]/35 text-[#F7F6F2] font-medium shadow-[0_0_20px_-6px_rgba(200,217,138,0.4)]"
                  : "border-[#F7F6F2]/12 bg-[#121611]/90 text-[#A8ACA2] hover:border-[#F7F6F2]/30 hover:text-[#F7F6F2]"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: node.color }}
              />
              <span className="truncate">{node.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
