"use client";

import { useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox, Html, OrbitControls } from "@react-three/drei";
import type { PatientRecord } from "./types";

function Card({ patient, position, color, onClick }: { patient: PatientRecord; position: [number, number, number]; color: string; onClick: () => void }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 1.5 + position[0]) * 0.05;
      if (hovered) {
        meshRef.current.scale.lerp(new THREE.Vector3(1.05, 1.05, 1.05), 0.1);
      } else {
        meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
      }
    }
  });

  return (
    <group position={position}>
      <RoundedBox
        ref={meshRef}
        args={[2.4, 1.2, 0.15]}
        radius={0.08}
        smoothness={4}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
      >
        <meshStandardMaterial color="#0a0a0a" metalness={0.2} roughness={0.6} />
      </RoundedBox>

      {/* Top accent bar */}
      <mesh position={[0, 0.52, 0.08]}>
        <boxGeometry args={[2.3, 0.08, 0.02]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Text content using Html for crispness */}
      <Html position={[0, 0.1, 0.1]} transform occlude distanceFactor={8} style={{ width: "220px", pointerEvents: "none" }}>
        <div className="flex flex-col items-center text-center">
          <span className="text-[11px] font-bold text-zinc-100">{patient.fullName}</span>
          <span className="mt-0.5 text-[9px] tabular-nums text-zinc-500">{patient.id}</span>
          <div className="mt-1 flex gap-2 text-[9px] text-zinc-600">
            <span>{patient.age ? `${patient.age} yrs` : "—"}</span>
            <span>{patient.gender || "—"}</span>
          </div>
        </div>
      </Html>
    </group>
  );
}

function ColumnHeader({ text, color, position }: { text: string; color: string; position: [number, number, number] }) {
  return (
    <group position={position}>
      <Html center distanceFactor={10} style={{ pointerEvents: "none" }}>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color }}>{text}</span>
          <div className="h-px w-8" style={{ background: color, opacity: 0.4 }} />
        </div>
      </Html>
    </group>
  );
}

function Scene({
  queue,
  processing,
  finished,
  onSelect,
}: {
  queue: PatientRecord[];
  processing: PatientRecord[];
  finished: PatientRecord[];
  onSelect: (id: string) => void;
}) {
  const colQueueX = -6;
  const colProgressX = 0;
  const colDoneX = 6;
  const startY = 2;
  const stepY = 1.6;

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={0.8} color="#ffffff" />
      <pointLight position={[-10, -5, 5]} intensity={0.3} color="#c4a882" />

      <ColumnHeader text="Queue" color="#60a5fa" position={[colQueueX, 4.2, 0]} />
      {queue.map((p, i) => (
        <Card key={p.id} patient={p} position={[colQueueX, startY - i * stepY, 0]} color="#60a5fa" onClick={() => onSelect(p.id)} />
      ))}

      <ColumnHeader text="Processing" color="#fbbf24" position={[colProgressX, 4.2, 0]} />
      {processing.map((p, i) => (
        <Card key={p.id} patient={p} position={[colProgressX, startY - i * stepY, 0]} color="#fbbf24" onClick={() => onSelect(p.id)} />
      ))}

      <ColumnHeader text="Completed" color="#4ade80" position={[colDoneX, 4.2, 0]} />
      {finished.map((p, i) => (
        <Card key={p.id} patient={p} position={[colDoneX, startY - i * stepY, 0]} color="#4ade80" onClick={() => onSelect(p.id)} />
      ))}

      {/* Subtle grid floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#050505" metalness={0.1} roughness={0.9} />
      </mesh>
      <gridHelper args={[40, 40, "#1a1a1a", "#111111"]} position={[0, -3.99, 0]} />
    </>
  );
}

export default function KanbanBoard3D({
  queue,
  processing,
  finished,
  onSelectPatient,
}: {
  queue: PatientRecord[];
  processing: PatientRecord[];
  finished: PatientRecord[];
  onSelectPatient: (id: string) => void;
}) {
  return (
    <div className="h-[60vh] w-full overflow-hidden rounded-xl border border-white/5 bg-black">
      <Canvas camera={{ position: [0, 2, 14], fov: 45 }}>
        <Scene queue={queue} processing={processing} finished={finished} onSelect={onSelectPatient} />
        <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} minPolarAngle={0.2} maxPolarAngle={Math.PI / 2.1} />
      </Canvas>
    </div>
  );
}
