import { useState } from "react";

export default function RegisterPage({ loginPath }) {
  const [message, setMessage] = useState("");
  return (
    <main className="public-home setup-page">
      <header><a className="public-logo" href="/">airpx<span>cloud</span></a><a href={loginPath}>Anmelden</a></header>
      <section className="setup-card">
        <p className="public-kicker">KONTO EINRICHTEN</p>
        <h1>Mit deinem Server verbinden</h1>
        <p>Deine Eingaben werden nicht übertragen oder gespeichert.</p>
        <label htmlFor="server-address">Serveradresse</label>
        <input id="server-address" name="serverAddress" type="url" placeholder="https://dein-server.example" autoComplete="url" />
        <label htmlFor="admin-username">Admin-Benutzername</label>
        <input id="admin-username" name="adminUsername" autoComplete="username" />
        <label htmlFor="admin-password">Admin-Passwort</label>
        <input id="admin-password" name="adminPassword" type="password" autoComplete="current-password" />
        <button className="register-submit" type="button" onClick={() => setMessage("Die Serverregistrierung ist noch nicht verfügbar.")}>Registrieren</button>
        {message && <p className="register-message" role="status">{message}</p>}
      </section>
    </main>
  );
}
