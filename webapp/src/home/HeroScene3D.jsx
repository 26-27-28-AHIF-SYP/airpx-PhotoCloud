import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const { damp, lerp, clamp, smoothstep: ss, degToRad } = THREE.MathUtils;

const FLOOR_Y = -0.61;
const PHONE_POSITION = [-1.35, -0.09, 0];
const CLOUD_POSITION = [0.35, 0.12, 0];
const LAPTOP_POSITION = [1.45, -0.24, -0.08];

// Visible area (w, h) and focus point (x, y) per chapter. Blended by scroll progress.
const CHAPTERS = {
  phone: { w: 2.6, h: 1.5, x: -0.85, y: 0.07 },
  transfer: { w: 3.9, h: 1.7, x: -0.5, y: 0.07 },
  devices: { w: 4.6, h: 1.7, x: 0.2, y: 0.07 },
};

// Cloud bumps: x, y, z, radius, color (lighter on top)
const CLOUD_BUMPS = [
  [-0.34, -0.04, 0, 0.43, "#1f9e66"],
  [-0.04, 0.12, 0, 0.52, "#35b87f"],
  [0.31, 0.02, 0, 0.44, "#1f9e66"],
  [0.56, -0.08, 0, 0.32, "#178a58"],
  [-0.58, -0.12, 0, 0.32, "#178a58"],
  [0.02, -0.2, 0, 0.52, "#12794d"],
];

const CARD_PALETTES = [
  { skyTop: "#9fd8b4", skyBottom: "#4fae7c", sun: "#ffd166", hill1: "#2f8f62", hill2: "#1f6f4b" },
  { skyTop: "#ffc9a3", skyBottom: "#f08a5d", sun: "#fff1b8", hill1: "#c96a45", hill2: "#8f4a32" },
  { skyTop: "#a8d4f2", skyBottom: "#5a9fd4", sun: "#fff6c9", hill1: "#3f7fb0", hill2: "#2b5f8a" },
];

function makeTexture(index) {
  const p = CARD_PALETTES[index];
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, p.skyTop);
  sky.addColorStop(1, p.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 320);

  ctx.fillStyle = p.sun;
  ctx.beginPath();
  ctx.arc(186 - index * 24, 84 + index * 8, 29, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = p.hill1;
  ctx.beginPath();
  ctx.moveTo(0, 220);
  ctx.quadraticCurveTo(86, 132, 142, 214);
  ctx.quadraticCurveTo(204, 148, 256, 202);
  ctx.lineTo(256, 320);
  ctx.lineTo(0, 320);
  ctx.fill();

  ctx.fillStyle = p.hill2;
  ctx.beginPath();
  ctx.moveTo(0, 265);
  ctx.quadraticCurveTo(90, 208, 155, 267);
  ctx.quadraticCurveTo(207, 220, 256, 255);
  ctx.lineTo(256, 320);
  ctx.lineTo(0, 320);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Scene({ progress, pointer }) {
  const shift = useRef();
  const tilt = useRef();
  const cards = useRef([]);
  const cloud = useRef();
  const laptop = useRef();
  const smoothed = useRef(null);

  const textures = useMemo(() => [0, 1, 2].map(makeTexture), []);
  const path = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.02, 0.0, 0.35),
        new THREE.Vector3(-0.8, 0.65, 0.45),
        new THREE.Vector3(-0.1, 0.6, 0.35),
        new THREE.Vector3(0.33, 0.2, 0.12),
      ]),
    [],
  );

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  useFrame(({ camera, size, clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const time = clock.elapsedTime;

    // One smoothing step for the scroll; everything else derives from it.
    if (smoothed.current === null) smoothed.current = progress.current;
    smoothed.current = damp(smoothed.current, progress.current, 5, dt);
    const s = smoothed.current;

    // Continuous framing: blend chapter rectangles instead of switching.
    const a = ss(s, 0.1, 0.45);
    const b = ss(s, 0.65, 0.95);
    const mix = (k) => lerp(lerp(CHAPTERS.phone[k], CHAPTERS.transfer[k], a), CHAPTERS.devices[k], b);
    const w = mix("w");
    const h = mix("h");
    const fx = mix("x");
    const fy = mix("y");

    const aspect = size.width / size.height;
    const wide = aspect > 1.1;
    const fracX = wide ? 0.44 : 0.94;
    const fracY = wide ? 0.6 : 0.5;
    const halfTan = Math.tan(degToRad(camera.fov / 2));
    const dist = Math.max(h / fracY / (2 * halfTan), w / fracX / (2 * halfTan * aspect));
    camera.position.set(0, 0, dist);

    const visH = 2 * halfTan * dist;
    const visW = visH * aspect;
    const shiftX = wide ? visW * 0.22 : 0;
    const shiftY = wide ? 0 : -visH * 0.22;

    if (shift.current) {
      shift.current.position.set(-fx + shiftX, -fy + shiftY, 0);
    }
    if (tilt.current) {
      tilt.current.rotation.y = damp(tilt.current.rotation.y, pointer.current.x * 0.04, 2.5, dt);
      tilt.current.rotation.x = damp(tilt.current.rotation.x, pointer.current.y * 0.02, 2.5, dt);
    }

    // Cards: staggered travel along the curve, active from the first frame.
    const u = clamp((s - 0.08) / 0.7, 0, 1);
    let pulse = 0;
    cards.current.forEach((card, i) => {
      if (!card) return;
      const t = ss(clamp((u - i * 0.18) / 0.64, 0, 1), 0, 1);
      const p = path.getPointAt(t);
      const idle = (1 - t) * 0.014;
      card.position.set(
        p.x + (1 - t) * i * 0.05,
        p.y + (1 - t) * i * 0.035 + Math.sin(time * 1.4 + i * 1.7) * idle,
        p.z + (1 - t) * i * 0.03,
      );
      card.rotation.y = -0.12 + i * 0.1 + t * 0.2;
      card.rotation.z = (i - 1) * 0.1 * (1 - t) + Math.sin(time + i) * 0.02 * (1 - t);
      const size01 = lerp(1, 0.001, ss(t, 0.82, 1));
      card.scale.setScalar(size01);
      pulse += Math.sin(Math.PI * clamp((t - 0.8) / 0.2, 0, 1)) * 0.03;
    });

    if (cloud.current) {
      cloud.current.position.y = CLOUD_POSITION[1] + Math.sin(time * 0.9) * 0.025;
      cloud.current.scale.setScalar(1 + pulse);
    }

    if (laptop.current) {
      const reveal = ss(s, 0.55, 0.88);
      laptop.current.visible = reveal > 0.01;
      laptop.current.scale.setScalar(lerp(0.85, 1, reveal));
      laptop.current.position.y = LAPTOP_POSITION[1] - (1 - reveal) * 0.12;
    }
  });

  return (
    <group ref={shift}>
      <group ref={tilt}>
        <group position={PHONE_POSITION}>
          <RoundedBox args={[0.47, 1.02, 0.105]} radius={0.075} smoothness={5}>
            <meshStandardMaterial color="#f1f3ee" roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, 0, 0.055]}>
            <planeGeometry args={[0.405, 0.89]} />
            <meshStandardMaterial color="#8fd6a8" roughness={0.6} emissive="#2f9e62" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, -0.47, 0.057]}>
            <boxGeometry args={[0.08, 0.012, 0.004]} />
            <meshStandardMaterial color="#718675" roughness={0.8} />
          </mesh>
        </group>

        <group ref={cloud} position={CLOUD_POSITION}>
          {CLOUD_BUMPS.map(([x, y, z, radius, color], i) => (
            <mesh key={i} position={[x, y, z]}>
              <sphereGeometry args={[radius, 64, 64]} />
              <meshStandardMaterial color={color} roughness={0.7} metalness={0} emissive={color} emissiveIntensity={0.14} />
            </mesh>
          ))}
        </group>

        <group ref={laptop} position={LAPTOP_POSITION}>
          <RoundedBox args={[0.94, 0.62, 0.055]} radius={0.035} smoothness={5}>
            <meshStandardMaterial color="#eef2ea" roughness={0.65} />
          </RoundedBox>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.82, 0.49]} />
            <meshStandardMaterial color="#9fd8b4" roughness={0.7} emissive="#2f9e62" emissiveIntensity={0.3} />
          </mesh>
          <RoundedBox position={[0, -0.34, 0.08]} args={[1.12, 0.055, 0.48]} radius={0.025} smoothness={4}>
            <meshStandardMaterial color="#c9d6cb" roughness={0.7} />
          </RoundedBox>
        </group>

        {textures.map((texture, i) => (
          <group key={i} ref={(el) => { cards.current[i] = el; }}>
            <RoundedBox args={[0.34, 0.44, 0.025]} radius={0.018} smoothness={4}>
              <meshStandardMaterial color="#fbfaf4" roughness={0.7} />
            </RoundedBox>
            <mesh position={[0, 0, 0.014]}>
              <planeGeometry args={[0.29, 0.37]} />
              <meshStandardMaterial map={texture} roughness={0.75} />
            </mesh>
          </group>
        ))}

        <ContactShadows position={[0, FLOOR_Y, 0]} opacity={0.35} scale={9} blur={2.6} far={2} resolution={512} />
      </group>
    </group>
  );
}

export default function HeroScene3D({ progress, onContextLost, onRenderer }) {
  const host = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.01,
    });
    if (host.current) observer.observe(host.current);
    const onVisibility = () => setActive(visible && !document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    setActive(visible && !document.hidden);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [visible]);

  useEffect(
    () => () => {
      host.current?.querySelectorAll("canvas").forEach((canvas) => {
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      });
    },
    [],
  );

  return (
    <div
      ref={host}
      className="hero-art-3d"
      aria-hidden="true"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = {
          x: ((e.clientX - r.left) / r.width - 0.5) * 2,
          y: ((e.clientY - r.top) / r.height - 0.5) * 2,
        };
      }}
    >
      <Canvas
        dpr={[1, 2]}
        frameloop={active ? "always" : "never"}
        camera={{ position: [0, 0, 6], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener("webglcontextlost", (event) => {
            event.preventDefault();
            onContextLost?.();
          }, { once: true });
          const context = gl.getContext();
          const info = context.getExtension("WEBGL_debug_renderer_info");
          onRenderer?.(info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER));
        }}
      >
        <ambientLight intensity={0.6} />
        <hemisphereLight args={["#f5f2e9", "#90a18e", 0.7]} />
        <directionalLight position={[-3, 5, 6]} intensity={1.5} />
        <directionalLight position={[4, 2, 3]} intensity={0.5} color="#e3f4e8" />
        <directionalLight position={[2, 3, -3]} intensity={0.8} color="#bff0d4" />
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={1.2} color="#fff8e9" position={[-3, 2, 4]} scale={[4, 2, 1]} />
          <Lightformer form="rect" intensity={0.7} color="#d8e4d7" position={[3, 1, 2]} scale={[3, 2, 1]} />
        </Environment>
        <Scene progress={progress} pointer={pointer} />
      </Canvas>
    </div>
  );
}
