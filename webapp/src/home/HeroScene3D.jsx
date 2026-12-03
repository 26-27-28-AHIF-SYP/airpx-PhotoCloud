import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const CHAPTER_ONE_END = 0.33;
const CHAPTER_TWO_END = 0.66;
const PHONE_POSITION = [-1.25, -0.15, 0];
const VAULT_POSITION = [0.55, 0, 0];
const LAPTOP_POSITION = [1.65, -0.1, -0.1];

function Scene({ progress, pointer }) {
  const root = useRef();
  const cameraGoal = useRef(new THREE.Vector3(0, 0, 4.2));
  const cardRefs = useRef([]);
  useFrame(({ camera }, delta) => {
    const p = progress.current;
    const chapterTwo = THREE.MathUtils.clamp((p - CHAPTER_ONE_END) / (CHAPTER_TWO_END - CHAPTER_ONE_END), 0, 1);
    const chapterThree = THREE.MathUtils.clamp((p - CHAPTER_TWO_END) / (1 - CHAPTER_TWO_END), 0, 1);
    const targetX = THREE.MathUtils.lerp(0, 0.35, chapterThree);
    cameraGoal.current.set(targetX, pointer.current.y * -0.08, THREE.MathUtils.lerp(4.2, 6.4, chapterThree));
    camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoal.current.x, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoal.current.y, 3, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoal.current.z, 3, delta);
    camera.lookAt(0, 0, 0);
    if (!root.current) return;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, pointer.current.x * 0.08, 3, delta);
    root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, pointer.current.y * -0.04, 3, delta);
    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      const arc = i === 0 ? 0.45 : -0.35;
      card.position.set(THREE.MathUtils.lerp(PHONE_POSITION[0], VAULT_POSITION[0], chapterTwo), PHONE_POSITION[1] + Math.sin(chapterTwo * Math.PI) * arc + i * 0.28, 0.45 - chapterTwo * 0.5 + i * 0.05);
      card.rotation.z = THREE.MathUtils.damp(card.rotation.z, (i ? -0.12 : 0.12) * chapterTwo, 4, delta);
      card.scale.setScalar(THREE.MathUtils.lerp(1, 0.55, chapterTwo));
    });
    root.current.position.x = THREE.MathUtils.damp(root.current.position.x, THREE.MathUtils.lerp(0, -0.2, chapterThree), 3, delta);
  });
  return <group ref={root}>
    <mesh position={VAULT_POSITION}><dodecahedronGeometry args={[0.8, 0]} /><meshStandardMaterial color="#dce5dc" roughness={0.85} /></mesh>
    <mesh position={[VAULT_POSITION[0], -0.18, 0.08]}><boxGeometry args={[1.15, 0.58, 0.88]} /><meshStandardMaterial color="#315d4a" roughness={0.65} /></mesh>
    <mesh position={PHONE_POSITION}><boxGeometry args={[0.55, 1.05, 0.12]} /><meshStandardMaterial color="#26352e" roughness={0.4} /></mesh>
    <group position={LAPTOP_POSITION}><mesh><boxGeometry args={[1.15, 0.72, 0.07]} /><meshStandardMaterial color="#34483d" /></mesh><mesh position={[0, -0.42, 0.08]}><boxGeometry args={[1.35, 0.06, 0.5]} /><meshStandardMaterial color="#89998e" /></mesh></group>
    {[0, 1, 2].map((i) => <mesh key={i} ref={(el) => { cardRefs.current[i] = el; }}><planeGeometry args={[0.38, 0.48]} /><meshStandardMaterial color={["#9eb7a6", "#e4e9e3", "#bacdbf"][i]} side={THREE.DoubleSide} /></mesh>)}
  </group>;
}

export default function HeroScene3D({ progress }) {
  const host = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.01 });
    if (host.current) observer.observe(host.current);
    const onVisibility = () => setActive(visible && !document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    setActive(visible && !document.hidden);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [visible]);
  useEffect(() => () => {
    host.current?.querySelectorAll("canvas").forEach((canvas) => {
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
  }, []);
  return <div ref={host} className="hero-art-3d" aria-hidden="true" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); pointer.current = { x: ((e.clientX-r.left)/r.width-.5)*2, y: ((e.clientY-r.top)/r.height-.5)*2 }; }}>
    <Canvas dpr={[1, 2]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 4.2], fov: 40 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={1.8} /><directionalLight position={[3, 4, 5]} intensity={2} /><Scene progress={progress} pointer={pointer} />
    </Canvas>
  </div>;
}
