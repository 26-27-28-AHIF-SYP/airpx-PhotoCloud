import React, { useState } from "react";

function ApiLoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await onLogin(email.trim(), password);
    } catch (loginError) {
      setError(loginError.message || "Anmeldung fehlgeschlagen.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="api-login-shell">
      <form className="api-login-card" onSubmit={submit}>
        <p className="detail-kicker">AIRPX PHOTOCLOUD</p>
        <h1>Mit deinem Server verbinden</h1>
        <p>Die Anmeldung verbindet diese Vorschau mit dem konfigurierten PhotoCloud-Server.</p>
        <label>
          E-Mail
          <input
            autoComplete="username"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label>
          Passwort
          <input
            autoComplete="current-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="detail-action-button" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Anmeldung läuft …" : "Anmelden"}
        </button>
      </form>
    </main>
  );
}

export { ApiLoginPage };
