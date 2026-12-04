import { lazy, Suspense, useEffect, useRef, useState } from "react";
import HeroScene from "./HeroScene.jsx";
import useScrollProgress from "./useScrollProgress.js";
const HeroScene3D = lazy(() => import("./HeroScene3D.jsx"));
function canRender3D() {
  const nav = navigator;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (nav.connection?.saveData || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 4)) return false;
  try { const canvas = document.createElement("canvas"); return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl"))); } catch { return false; }
}
export default function HeroArtwork() {
  const section = useRef(null);
  const progress = useScrollProgress(section);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => setEnabled(canRender3D()), []);
  return <section ref={section} className={`hero-scroll-section${enabled ? " has-3d" : ""}`} aria-label="Foto-Synchronisierung in drei Schritten"><div className="hero-sticky-stage"><div className="hero-copy"><p className="public-kicker">DEINE FOTOS. DEIN KONTO.</p><h1>Fotos sicher<br/>bei dir zuhause.</h1><p>AirPx sichert Fotos von Android und iOS in deinem persönlichen Konto und macht sie im Web zugänglich.</p><div className="home-actions"><a className="public-cta" href="/login">Anmelden</a></div><ol className="hero-chapters"><li>Fotos gelangen vom Smartphone in dein Konto.</li><li>Fehlende Fotos werden geprüft und übertragen.</li><li>Du greifst auf deine Fotos auch im Web zu.</li></ol></div><div className="hero-artwork"><HeroScene />{enabled && <Suspense fallback={null}><HeroScene3D progress={progress} /></Suspense>}</div></div></section>;
}
