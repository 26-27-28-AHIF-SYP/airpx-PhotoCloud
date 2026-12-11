import React, { useState } from "react";

function ApiLoginPage({ onLogin, onRegister }) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        if (password !== passwordConfirmation) {
          setError("Die Passwörter stimmen nicht überein.");
          return;
        }
        await onRegister(username.trim(), email.trim().toLowerCase(), password);
        setMessage("Konto erstellt. Du kannst dich jetzt anmelden.");
        setIsRegistering(false);
        setUsername("");
        setPassword("");
        setPasswordConfirmation("");
      } else {
        await onLogin(email.trim(), password);
      }
    } catch (submitError) {
      setError(submitError.message || (isRegistering ? "Registrierung fehlgeschlagen." : "Anmeldung fehlgeschlagen."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="public-home login-page">
      <header>
        <a className="public-logo" href="/">airpx<span>cloud</span></a>
        <a href="/register">Registrieren</a>
      </header>
      <form aria-labelledby="login-title" className="login-card setup-card" onSubmit={submit}>
        <span className="login-brand">airpx<span>cloud</span></span>
        <h1 id="login-title">{isRegistering ? "Konto erstellen" : "Bei PhotoCloud anmelden"}</h1>
        <p>
          {isRegistering
            ? "Erstelle dein PhotoCloud-Konto, um deine Fotos sicher zu verwalten."
            : "Melde dich mit deinem PhotoCloud-Konto an, um deine Fotos zu sehen."}
        </p>
        {isRegistering && (
          <>
            <label htmlFor="register-username">Nutzername</label>
            <input
              autoComplete="username"
              id="register-username"
              onChange={(event) => setUsername(event.target.value)}
              required
              value={username}
            />
          </>
        )}
        <label htmlFor="login-email">E-Mail</label>
        <input
          id="login-email"
          autoComplete="username"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        <label htmlFor="login-password">Passwort</label>
        <input
          id="login-password"
          autoComplete={isRegistering ? "new-password" : "current-password"}
          minLength={isRegistering ? 8 : undefined}
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
        {isRegistering && (
          <>
            <label htmlFor="register-password-confirmation">Passwort wiederholen</label>
            <input
              id="register-password-confirmation"
              autoComplete="new-password"
              minLength={8}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              required
              type="password"
              value={passwordConfirmation}
            />
          </>
        )}
        {message && <p className="login-message" role="status">{message}</p>}
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="login-submit" disabled={isSubmitting} type="submit">
          {isSubmitting
            ? (isRegistering ? "Konto wird erstellt …" : "Anmeldung läuft …")
            : (isRegistering ? "Registrieren" : "Anmelden")}
        </button>
        <button
          className="login-switch"
          onClick={() => {
            setIsRegistering((registering) => !registering);
            setError("");
            setMessage("");
            setPassword("");
            setPasswordConfirmation("");
          }}
          type="button"
        >
          {isRegistering ? "Du hast bereits ein Konto? Anmelden" : "Noch kein Konto? Registrieren"}
        </button>
      </form>
    </main>
  );
}

export { ApiLoginPage };
