import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import HeroScene from "./HeroScene.jsx";
import useScrollProgress from "./useScrollProgress.js";

const HeroScene3D = lazy(() => import("./HeroScene3D.jsx"));
const debugEnabled = new URLSearchParams(window.location.search).get("debug") === "1";

function probeWebGL() {
  const result = { webgl2: false, webgl1: false };
  try {
    for (const [name, key] of [["webgl2", "webgl2"], ["webgl", "webgl1"]]) {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext(name);
      result[key] = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch { /* A failed context probe means that API is unavailable. */ }
  return result;
}

function getCapabilities() {
  const gl = probeWebGL();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection?.saveData === true;
  let reason = "3D enabled";
  if (!gl.webgl2 && !gl.webgl1) reason = "WebGL context creation failed";
  else if (reducedMotion) reason = "prefers-reduced-motion: reduce";
  else if (saveData) reason = "navigator.connection.saveData is true";
  return { ...gl, reducedMotion, saveData, enabled: reason === "3D enabled", reason };
}

class SceneErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) {
    const message = error?.message || String(error);
    console.error("Hero 3D scene failed:", error);
    this.props.onError(message);
  }
  render() { return this.state.failed ? null : this.props.children; }
}

function DebugPanel({ capabilities, enabled, reason, error, renderer }) {
  if (!debugEnabled) return null;
  const lines = [
    `scene: ${enabled ? "3D" : "CSS fallback"} (${reason})`,
    `webgl2: ${capabilities.webgl2} | webgl1: ${capabilities.webgl1}`,
    `reducedMotion: ${capabilities.reducedMotion} | saveData: ${capabilities.saveData}`,
    `hardwareConcurrency: ${navigator.hardwareConcurrency ?? "unknown"} | deviceMemory: ${navigator.deviceMemory ?? "unknown"}`,
    `devicePixelRatio: ${window.devicePixelRatio} | viewport: ${window.innerWidth}x${window.innerHeight}`,
    `renderer: ${renderer || "unavailable"}`,
    `userAgent: ${navigator.userAgent}`,
    ...(error ? [`last error: ${error}`] : []),
  ];
  return <pre className="hero-debug-panel">{lines.join("\n")}</pre>;
}

export default function HeroArtwork() {
  const section = useRef(null);
  const progress = useScrollProgress(section);
  const [capabilities, setCapabilities] = useState({ webgl2: false, webgl1: false, reducedMotion: false, saveData: false, enabled: false, reason: "Checking WebGL" });
  const [sceneFailed, setSceneFailed] = useState(false);
  const [error, setError] = useState("");
  const [renderer, setRenderer] = useState("");
  useEffect(() => setCapabilities(getCapabilities()), []);
  const enabled = capabilities.enabled && !sceneFailed;
  const reason = sceneFailed ? "3D scene error" : capabilities.reason;
  const reportError = (message) => { setError(message); setSceneFailed(true); };

  return <section ref={section} className={`hero-scroll-section${enabled ? " has-3d" : ""}`} aria-label="Foto-Synchronisierung in drei Schritten">
    <div className="hero-sticky-stage"><div className="hero-copy"><p className="public-kicker">DEINE FOTOS. DEIN KONTO.</p><h1>Fotos sicher<br/>bei dir zuhause.</h1><p>AirPx sichert Fotos von Android und iOS in deinem persönlichen Konto und macht sie im Web zugänglich.</p><div className="home-actions"><a className="public-cta" href="/login">Anmelden</a></div><ol className="hero-chapters"><li>Fotos gelangen vom Smartphone in dein Konto.</li><li>Fehlende Fotos werden geprüft und übertragen.</li><li>Du greifst auf deine Fotos auch im Web zu.</li></ol></div><div className="hero-artwork"><HeroScene />{enabled && <SceneErrorBoundary onError={reportError}><Suspense fallback={null}><HeroScene3D progress={progress} onContextLost={() => reportError("webglcontextlost") } onRenderer={setRenderer} /></Suspense></SceneErrorBoundary>}</div></div>
    <DebugPanel capabilities={capabilities} enabled={enabled} reason={reason} error={error} renderer={renderer}/>
  </section>;
}
