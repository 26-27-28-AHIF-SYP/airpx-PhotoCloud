import { useState } from "react";
import { Card, Input } from "../components/ui.jsx";

export default function RegisterPage() {
  const [message, setMessage] = useState("");
  return (
    <main className="public-home setup-page">
      <Card className="setup-card">
        <p className="public-kicker">KONTO EINRICHTEN</p>
        <h1>Mit deinem Server verbinden</h1>
        <p>Deine Eingaben werden nicht übertragen oder gespeichert.</p>
        <label htmlFor="server-address">Serveradresse</label>
        <Input id="server-address" name="serverAddress" type="url" placeholder="https://dein-server.example" autoComplete="url" />
        <label htmlFor="admin-username">Admin-Benutzername</label>
        <Input id="admin-username" name="adminUsername" autoComplete="username" />
        <label htmlFor="admin-password">Admin-Passwort</label>
        <Input id="admin-password" name="adminPassword" type="password" autoComplete="current-password" />
        <button className="register-submit" type="button" onClick={() => setMessage("Die Serverregistrierung ist noch nicht verfügbar.")}>Registrieren</button>
        {message && <p className="register-message" role="status">{message}</p>}
      </Card>
    </main>
  );
}
