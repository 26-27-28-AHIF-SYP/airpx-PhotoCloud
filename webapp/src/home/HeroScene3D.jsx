import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const CHAPTER_ONE_END = 0.33;
const CHAPTER_TWO_END = 0.66;
const PHONE_POSITION = [-1.35, -0.05, 0];
const VAULT_POSITION = [0.35, -0.05, 0];
const LAPTOP_POSITION = [1.75, -0.12, -0.08];
function makeTexture(index) {
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 320;
  const ctx = canvas.getContext("2d"); const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, index === 1 ? "#d8e3d8" : "#e8e8db"); sky.addColorStop(1, "#c5d5c7"); ctx.fillStyle = sky; ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = "#e9dfc7"; ctx.beginPath(); ctx.arc(186 - index * 24, 84 + index * 8, 29, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = index === 2 ? "#7f9d87" : "#91a993"; ctx.beginPath(); ctx.moveTo(0, 220); ctx.quadraticCurveTo(86, 132, 142, 214); ctx.quadraticCurveTo(204, 148, 256, 202); ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
  ctx.fillStyle = "#718d79"; ctx.beginPath(); ctx.moveTo(0, 265); ctx.quadraticCurveTo(90, 208, 155, 267); ctx.quadraticCurveTo(207, 220, 256, 255); ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}
function Scene({ progress, pointer }) {
  const root = useRef(); const cameraGoal = useRef(new THREE.Vector3(0, 0, 5.2)); const cards = useRef([]); const lid = useRef();
  const textures = useMemo(() => [0, 1, 2].map(makeTexture), []);
  const path = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-1.07, 0.05, 0.48), new THREE.Vector3(-0.88, 0.62, 0.44), new THREE.Vector3(-0.12, 0.48, 0.35), new THREE.Vector3(0.43, 0.18, 0.28)]), []);
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);
  useFrame(({ camera }, delta) => {
    const p = progress.current; const travel = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((p - CHAPTER_ONE_END) / (CHAPTER_TWO_END - CHAPTER_ONE_END), 0, 1), 0, 1);
    const pullback = THREE.MathUtils.clamp((p - CHAPTER_TWO_END) / (1 - CHAPTER_TWO_END), 0, 1);
    cameraGoal.current.set(pullback * 0.2, pointer.current.y * -0.04, THREE.MathUtils.lerp(5.2, 7.1, pullback));
    camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoal.current.x, 3, delta); camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoal.current.y, 3, delta); camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoal.current.z, 3, delta); camera.lookAt(0, 0, 0);
    if (!root.current) return;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, pointer.current.x * 0.035, 2.5, delta);
    cards.current.forEach((card, i) => { if (!card) return; const t = THREE.MathUtils.clamp(travel * 1.16 - i * 0.08, 0, 1); card.position.lerp(path.getPointAt(t), 1 - Math.exp(-delta * 9)); card.rotation.y = THREE.MathUtils.damp(card.rotation.y, -0.12 + i * 0.1 + t * 0.16, 4, delta); card.rotation.z = THREE.MathUtils.damp(card.rotation.z, (i - 1) * 0.045, 4, delta); card.scale.setScalar(THREE.MathUtils.lerp(1, 0.12, THREE.MathUtils.smoothstep(t, 0.75, 1))); });
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, -travel * 1.18, 5, delta);
    root.current.position.x = THREE.MathUtils.damp(root.current.position.x, -pullback * 0.18, 3, delta);
  });
  return <group ref={root}>
    <group position={PHONE_POSITION}><RoundedBox args={[0.47, 1.02, 0.105]} radius={0.075} smoothness={5}><meshStandardMaterial color="#d9e1d8" roughness={0.72} /></RoundedBox><mesh position={[0, 0, 0.055]}><planeGeometry args={[0.405, 0.89]} /><meshStandardMaterial color="#b9cbbd" roughness={0.82} /></mesh><mesh position={[0, -0.47, 0.057]}><boxGeometry args={[0.08, 0.012, 0.004]} /><meshStandardMaterial color="#718675" roughness={0.8} /></mesh></group>
    <group position={VAULT_POSITION}><RoundedBox args={[0.93, 0.76, 0.82]} radius={0.12} smoothness={8}><meshStandardMaterial color="#dfe7dd" roughness={0.82} /></RoundedBox><mesh position={[0, -0.02, 0.42]}><circleGeometry args={[0.12, 64]} /><meshStandardMaterial color="#315d4a" roughness={0.76} /></mesh><group ref={lid} position={[0, 0.39, 0]}><RoundedBox args={[0.96, 0.16, 0.86]} radius={0.075} smoothness={8}><meshStandardMaterial color="#315d4a" roughness={0.78} /></RoundedBox></group></group>
    <group position={LAPTOP_POSITION}><RoundedBox args={[0.94, 0.62, 0.055]} radius={0.035} smoothness={5}><meshStandardMaterial color="#dfe6dc" roughness={0.76} /></RoundedBox><mesh position={[0, 0, 0.03]}><planeGeometry args={[0.82, 0.49]} /><meshStandardMaterial color="#b9cbbb" roughness={0.85} /></mesh><RoundedBox position={[0, -0.34, 0.08]} args={[1.12, 0.055, 0.48]} radius={0.025} smoothness={4}><meshStandardMaterial color="#aabcae" roughness={0.78} /></RoundedBox></group>
    {textures.map((texture, i) => <group key={i} ref={(el) => { cards.current[i] = el; }}><RoundedBox args={[0.34, 0.44, 0.025]} radius={0.018} smoothness={4}><meshStandardMaterial color="#f0f0e8" roughness={0.78} /></RoundedBox><mesh position={[0, 0, 0.014]}><planeGeometry args={[0.29, 0.37]} /><meshStandardMaterial map={texture} roughness={0.82} /></mesh></group>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.72, 0]}><planeGeometry args={[8, 4]} /><meshStandardMaterial color="#f3f1e9" roughness={0.9} /></mesh><ContactShadows position={[0, -0.7, 0]} opacity={0.18} scale={5} blur={2.5} far={2.5} />
  </group>;
}
export default function HeroScene3D({ progress }) {
  const host = useRef(null); const pointer = useRef({ x: 0, y: 0 }); const [active, setActive] = useState(false); const [visible, setVisible] = useState(false);
  useEffect(() => { const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.01 }); if (host.current) observer.observe(host.current); const onVisibility = () => setActive(visible && !document.hidden); document.addEventListener("visibilitychange", onVisibility); setActive(visible && !document.hidden); return () => { observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); }; }, [visible]);
  useEffect(() => () => { host.current?.querySelectorAll("canvas").forEach((canvas) => { const gl = canvas.getContext("webgl2") || canvas.getContext("webgl"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); }); }, []);
  return <div ref={host} className="hero-art-3d" aria-hidden="true" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); pointer.current = { x: ((e.clientX-r.left)/r.width-.5)*2, y: ((e.clientY-r.top)/r.height-.5)*2 }; }}><Canvas dpr={[1, 2]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 5.2], fov: 36 }} gl={{ antialias: true, alpha: true }}><ambientLight intensity={0.72} /><directionalLight position={[-3, 5, 6]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} /><hemisphereLight args={["#f5f2e9", "#90a18e", 0.7]} /><Environment resolution={128}><Lightformer form="rect" intensity={1.2} color="#fff8e9" position={[-3, 2, 4]} scale={[4, 2, 1]} /><Lightformer form="rect" intensity={0.7} color="#d8e4d7" position={[3, 1, 2]} scale={[3, 2, 1]} /></Environment><Scene progress={progress} pointer={pointer} /></Canvas></div>;
}
