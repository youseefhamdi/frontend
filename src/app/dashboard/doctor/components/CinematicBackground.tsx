"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo, useState, useEffect } from "react";
import * as THREE from "three";

const NODE_COUNT = 120;
const CONNECTION_DISTANCE = 2.2;

function FloatingNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const lineRef = useRef<THREE.LineSegments>(null);
  const [particles] = useState(() =>
    Array.from({ length: NODE_COUNT }, () => ({
      x: (Math.random() - 0.5) * 20,
      y: (Math.random() - 0.5) * 14,
      z: (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 0.002,
      vy: (Math.random() - 0.5) * 0.002,
      vz: (Math.random() - 0.5) * 0.001,
      phase: Math.random() * Math.PI * 2,
      freq: 0.2 + Math.random() * 0.5,
    }))
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const lineMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: new THREE.Color("#c9b896"),
        transparent: true,
        opacity: 0.06,
      }),
    []
  );

  const lineGeometry = useMemo(() => new THREE.BufferGeometry(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const positions = [] as number[];

    for (let i = 0; i < NODE_COUNT; i++) {
      const p = particles[i];
      p.x += Math.sin(t * p.freq + p.phase) * 0.001 + p.vx;
      p.y += Math.cos(t * p.freq * 0.7 + p.phase) * 0.001 + p.vy;
      p.z += Math.sin(t * p.freq * 0.3 + p.phase) * 0.0005 + p.vz;

      // Bounds
      if (Math.abs(p.x) > 10) p.vx *= -1;
      if (Math.abs(p.y) > 7) p.vy *= -1;
      if (Math.abs(p.z) > 4) p.vz *= -1;

      const scale = 0.5 + Math.sin(t * p.freq + p.phase) * 0.3;
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(scale * 0.04);
      dummy.updateMatrix();
      meshRef.current?.setMatrixAt(i, dummy.matrix);

      // Connections
      for (let j = i + 1; j < NODE_COUNT; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dz = p.z - q.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < CONNECTION_DISTANCE) {
          positions.push(p.x, p.y, p.z, q.x, q.y, q.z);
        }
      }
    }

    meshRef.current!.instanceMatrix.needsUpdate = true;

    if (lineRef.current) {
      const arr = new Float32Array(positions);
      lineGeometry.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      lineGeometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <>
      <instancedMesh ref={meshRef} args={[undefined, undefined, NODE_COUNT]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#c9b896" transparent opacity={0.35} />
      </instancedMesh>
      <lineSegments ref={lineRef} geometry={lineGeometry} material={lineMaterial} />
    </>
  );
}

function DnaHelix() {
  const groupRef = useRef<THREE.Group>(null);
  const count = 48;
  const turns = 2.5;

  const nodes = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const t = (i / count) * turns * Math.PI * 2;
      const y = (i / count - 0.5) * 8;
      const r = 1.8;
      return {
        x1: Math.cos(t) * r,
        z1: Math.sin(t) * r,
        x2: Math.cos(t + Math.PI) * r,
        z2: Math.sin(t + Math.PI) * r,
        y,
        t,
      };
    });
  }, []);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={[6, 0, -5]} scale={0.7}>
      {nodes.map((n, i) => (
        <group key={i}>
          <mesh position={[n.x1, n.y, n.z1]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#eaddcf" transparent opacity={0.4} />
          </mesh>
          <mesh position={[n.x2, n.y, n.z2]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#eaddcf" transparent opacity={0.4} />
          </mesh>
          <lineSegments>
            <bufferGeometry>
              <bufferAttribute args={[new Float32Array([n.x1, n.y, n.z1, n.x2, n.y, n.z2]), 3]} attach="attributes-position" />
            </bufferGeometry>
            <lineBasicMaterial color="#c9b896" transparent opacity={0.15} />
          </lineSegments>
        </group>
      ))}
    </group>
  );
}

function AmbientParticles() {
  const count = 300;
  const ref = useRef<THREE.Points>(null);

  const [positions] = useState(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    return pos;
  });

  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.y += 0.0003;
      ref.current.rotation.x += 0.0001;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute args={[positions, 3]} attach="attributes-position" />
      </bufferGeometry>
      <pointsMaterial color="#7baaf7" size={0.04} transparent opacity={0.25} sizeAttenuation />
    </points>
  );
}

function VolumetricFog() {
  return (
    <mesh position={[0, 0, -8]} scale={[30, 20, 1]}>
      <planeGeometry args={[1, 1, 1, 1]} />
      <meshBasicMaterial color="#0a0a14" transparent opacity={0.35} />
    </mesh>
  );
}

export default function CinematicBackground() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 12], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <color attach="background" args={["transparent"]} />
        <VolumetricFog />
        <FloatingNodes />
        <DnaHelix />
        <AmbientParticles />
      </Canvas>
    </div>
  );
}
