import "./home.css";
import HeroArtwork from "./HeroArtwork.jsx";

export default function HomePage({ gettingStartedPath }) {
  return (
    <main className="public-home">
      <HeroArtwork />
      <section className="public-steps" aria-labelledby="public-steps-title">
        <h2 id="public-steps-title">So funktioniert’s</h2>
        <div>
          <article><b>01</b><h3>Fotos prüfen</h3><p>Die App vergleicht SHA-256-Prüfsummen mit deinem Konto.</p></article>
          <article><b>02</b><h3>Fehlende hochladen</h3><p>Nur noch nicht vorhandene Fotos werden übertragen.</p></article>
          <article><b>03</b><h3>Im Web ansehen</h3><p>Melde dich an, um deine gespeicherten Fotos aufzurufen.</p></article>
        </div>
      </section>
      <section className="public-trust" aria-labelledby="public-trust-title">
        <h2 id="public-trust-title">Dein Konto, deine Fotos</h2>
        <p>Fotos und Alben werden dem angemeldeten Konto zugeordnet. Die Webansicht lädt Inhalte über authentifizierte API-Anfragen.</p>
        <h2>Auf Android, iOS und im Web</h2>
        <p>AirPx bietet Apps für Android und iOS sowie den Webzugriff auf dein Konto.</p>
        <div className="get-started-cta"><a className="public-secondary" href={gettingStartedPath}>Loslegen</a></div>
      </section>
    </main>
  );
}
