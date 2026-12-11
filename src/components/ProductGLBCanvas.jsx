import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, OrbitControls } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function ProductMesh({ buffer }) {
  const [sceneObj, setSceneObj] = useState(null);
  const groupRef = useRef();

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.parse(buffer, '/models/', (g) => setSceneObj(g.scene), () => setSceneObj(null));
  }, [buffer]);

  useFrame((_, d) => {
    if (groupRef.current) groupRef.current.rotation.y += d * 0.2;
  });

  if (!sceneObj) return null;
  return (
    <group ref={groupRef}>
      <primitive object={sceneObj} />
    </group>
  );
}

export default function ProductGLBCanvas({ buffer, autoRotate }) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.5, 3.6], fov: 42 }}>
      <color attach="background" args={['#09090d']} />
      <ambientLight intensity={0.5} />
      <spotLight position={[4, 5, 4]} intensity={70} color="#06e5ff" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2} color="#f5b942" position={[0, 4, 2]} scale={[6, 2, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <ProductMesh buffer={buffer} />
      </Suspense>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]}>
        <planeGeometry args={[16, 16]} />
        <MeshReflectorMaterial blur={[200, 60]} resolution={256} mixStrength={25} color="#090a12" />
      </mesh>
      <OrbitControls enablePan={false} autoRotate={autoRotate} autoRotateSpeed={2} />
    </Canvas>
  );
}

