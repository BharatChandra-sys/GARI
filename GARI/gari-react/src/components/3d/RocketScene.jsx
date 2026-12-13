import React, { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Center, ContactShadows, Environment, Lightformer, OrbitControls, PerformanceMonitor, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { makeLiveryMaps, paintGeometry } from './livery';

const MODEL = '/models/rocket.glb';
const LENGTH = 1.75; // nose-to-tail length of the CDR model, in scene units
useGLTF.preload(MODEL);

/* The GARI rocket (CDR geometry) in the GARI livery, turning slowly. */
const Rocket = () => {
  const { scene } = useGLTF(MODEL);
  const group = useRef();

  const model = useMemo(() => {
    const clone = scene.clone(true);
    // Satin paint on fibreglass: broad, soft highlights rather than a glossy studio sheen.
    const paint = new THREE.MeshStandardMaterial({
      ...makeLiveryMaps(),
      bumpScale: 0.35,
      roughness: 1,
      metalness: 1,
      envMapIntensity: 0.55,
      side: THREE.DoubleSide,
    });
    clone.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry = paintGeometry(o.geometry);
      o.material = paint;
    });
    return clone;
  }, [scene]);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.2;
  });

  return (
    <group ref={group}>
      <Center>
        <primitive object={model} rotation={[-Math.PI / 2, 0, 0]} />
      </Center>
    </group>
  );
};

const Studio = () => (
  <Environment resolution={128}>
    <Lightformer form="rect" intensity={2.4} position={[0, 3, 2]} scale={[6, 2, 1]} />
    <Lightformer form="rect" intensity={1.2} position={[-4, 0, 1]} rotation-y={Math.PI / 2} scale={[4, 6, 1]} />
    <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[4, -1, -1]} rotation-y={-Math.PI / 2} scale={[3, 5, 1]} />
  </Environment>
);

/* Drag-to-rotate viewer for the Competitions page. */
const RocketScene = () => {
  const [dpr, setDpr] = useState(1.5);

  return (
    <Canvas
      dpr={[1, dpr]}
      camera={{ position: [1.8, 0.4, 2.6], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent', touchAction: 'pan-y' }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <hemisphereLight args={['#ffffff', '#181614', 1.1]} />
      <directionalLight position={[3, 4, 3]} intensity={2.4} />
      <directionalLight position={[-4, -1, -2]} intensity={0.9} color="#2b5bff" />
      {/* Cool rim from behind, so the silhouette separates from the night sky. */}
      <directionalLight position={[-2.5, 2, -4]} intensity={2.2} color="#d6e2ff" />
      <Suspense fallback={null}>
        <Rocket />
        <Studio />
        <ContactShadows position={[0, -LENGTH / 2 - 0.05, 0]} opacity={0.45} scale={3} blur={2.4} far={2} frames={1} />
      </Suspense>
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.7}
      />
    </Canvas>
  );
};

export default RocketScene;
