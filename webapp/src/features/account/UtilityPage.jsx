import React, { useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import { adminResources, latestNotification } from "../../data/mockData.js";

const pageTitles = {
  "Profil bearbeiten": "Profil bearbeiten",
  "Benachrichtigungen": "Benachrichtigungen",
  "Speicher & Abo": "Speicher & Abo",
  "Geräte & Sync": "Geräte & Synchronisierung",
  "Einstellungen": "Einstellungen",
  "Hilfe & Support": "Hilfe & Support",
  "Servereinstellungen": "Servereinstellungen",
  Abmelden: "Abmelden",
};

function UtilityPage({
  page,
  profile,
  onBack,
  onSaveProfile,
  onMockLogout,
  isAdmin,
}) {
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [emailDraft, setEmailDraft] = useState(profile.email);
  const [saved, setSaved] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("Plus");
  const [syncComplete, setSyncComplete] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [preferences, setPreferences] = useState({
    compactLayout: false,
    emailUpdates: true,
    showTags: true,
  });
  const [serverSettings, setServerSettings] = useState({
    photoLimit: "25",
    retention: "unlimited",
    maintenance: false,
  });

  const saveProfile = (event) => {
    event.preventDefault();
    const name = nameDraft.trim();
    const email = emailDraft.trim();
    if (!name || !email) return;
    onSaveProfile({ name, email });
    setSaved(true);
  };

  const togglePreference = (key) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  const updateServerSetting = (key, value) => {
    setServerSettings((current) => ({ ...current, [key]: value }));
  };

  return (
    <section aria-label={pageTitles[page]} className="utility-page">
      <button className="detail-back" onClick={onBack} type="button">
        <Icon name="chevron" size={16} /> Zurück zum Dashboard
      </button>
      <header className="utility-page-heading">
        <p className="detail-kicker">{isAdmin ? "SERVERVERWALTUNG" : "KONTO"}</p>
        <h2>{pageTitles[page]}</h2>
        <p>Vorschau der Kontofunktionen. Änderungen gelten nur bis zum Neuladen.</p>
      </header>

      {page === "Profil bearbeiten" && (
        <form className="utility-page-card utility-form" onSubmit={saveProfile}>
          <label>
            Anzeigename
            <input
              onChange={(event) => {
                setNameDraft(event.target.value);
                setSaved(false);
              }}
              required
              value={nameDraft}
            />
          </label>
          <label>
            E-Mail-Adresse
            <input
              onChange={(event) => {
                setEmailDraft(event.target.value);
                setSaved(false);
              }}
              required
              type="email"
              value={emailDraft}
            />
          </label>
          <button className="detail-action-button" type="submit">
            Profil speichern
          </button>
          {saved && <p className="utility-feedback" role="status">Profil für diese Vorschau aktualisiert.</p>}
        </form>
      )}

      {page === "Benachrichtigungen" && (
        <div className="utility-page-card utility-notifications">
          <div className="utility-card-heading">
            <div>
              <strong>Aktuelle Aktivitäten</strong>
              <span>Benachrichtigungen für dein Konto</span>
            </div>
            <button
              className="detail-action-button secondary"
              disabled={notificationsRead}
              onClick={() => setNotificationsRead(true)}
              type="button"
            >
              {notificationsRead ? "Alles gelesen" : "Alle als gelesen markieren"}
            </button>
          </div>
          <article className={`utility-notification ${notificationsRead ? "is-read" : ""}`}>
            <span className="utility-notification-icon"><Icon name="shared" size={18} /></span>
            <div>
              <strong>{latestNotification.title}</strong>
              <span>{latestNotification.detail}</span>
            </div>
            {!notificationsRead && <i aria-label="Ungelesen" />}
          </article>
          <article className="utility-notification is-read">
            <span className="utility-notification-icon"><Icon name="upload" size={18} /></span>
            <div>
              <strong>Dein Foto-Upload ist abgeschlossen</strong>
              <span>12 Fotos · vor 1 Tag</span>
            </div>
          </article>
        </div>
      )}

      {page === "Speicher & Abo" && (
        <>
          <div className="utility-page-card utility-storage-summary">
            <div className="utility-card-heading">
              <div><strong>Dein Speicher</strong><span>18,4 GB von 100 GB belegt</span></div>
              <strong>18 %</strong>
            </div>
            <progress aria-label="Speicherbelegung: 18 Prozent" max="100" value="18" />
            <div className="utility-storage-breakdown">
              <span>Fotos <strong>17,8 GB</strong></span>
              <span>Sonstige Daten <strong>0,6 GB</strong></span>
              <span>Verfügbar <strong>81,6 GB</strong></span>
            </div>
          </div>
          <div className="utility-plan-grid" role="radiogroup" aria-label="Vorschau-Abo auswählen">
            {[
              ["Free", "10 GB", "Kostenlos"],
              ["Plus", "100 GB", "2,99 € / Monat"],
              ["Family", "1 TB", "8,99 € / Monat"],
            ].map(([plan, storage, price]) => (
              <button
                aria-checked={selectedPlan === plan}
                className={`utility-plan ${selectedPlan === plan ? "selected" : ""}`}
                key={plan}
                onClick={() => setSelectedPlan(plan)}
                role="radio"
                type="button"
              >
                <strong>{plan}</strong><span>{storage}</span><small>{price}</small>
                {selectedPlan === plan && <i>Ausgewählt</i>}
              </button>
            ))}
          </div>
          <p className="utility-muted">Die Abo-Auswahl ist eine Vorschau und löst keine Zahlung aus.</p>
        </>
      )}

      {page === "Geräte & Sync" && (
        <div className="utility-page-card">
          <div className="utility-card-heading">
            <div><strong>Verbundene Geräte</strong><span>Gerätestatus aus der Vorschau</span></div>
            <button
              className="detail-action-button"
              onClick={() => setSyncComplete(true)}
              type="button"
            >
              {syncComplete ? "Synchronisiert" : "Jetzt synchronisieren"}
            </button>
          </div>
          <div className="utility-device-list">
            <article><Icon name="devices" size={20} /><div><strong>Nobara Laptop</strong><span>Dieses Gerät · zuletzt aktiv: jetzt</span></div><i>Verbunden</i></article>
            <article><Icon name="devices" size={20} /><div><strong>iPhone 15</strong><span>Automatisches Backup · vor 26 Min.</span></div><i>Bereit</i></article>
          </div>
          {syncComplete && <p className="utility-feedback" role="status">Vorschau-Synchronisierung abgeschlossen.</p>}
          <p className="utility-muted">Die Synchronisierung ist hier simuliert; es werden keine Gerätedaten übertragen.</p>
        </div>
      )}

      {page === "Einstellungen" && (
        <div className="utility-page-card utility-settings-list">
          <label>
            <span><strong>Kompakte Darstellung</strong><small>Weniger Abstand zwischen Elementen</small></span>
            <input checked={preferences.compactLayout} onChange={() => togglePreference("compactLayout")} type="checkbox" />
          </label>
          <label>
            <span><strong>E-Mail-Aktualisierungen</strong><small>Neuigkeiten zu geteilten Alben erhalten</small></span>
            <input checked={preferences.emailUpdates} onChange={() => togglePreference("emailUpdates")} type="checkbox" />
          </label>
          <label>
            <span><strong>Foto-Tags anzeigen</strong><small>Kategorien in der Galerie einblenden</small></span>
            <input checked={preferences.showTags} onChange={() => togglePreference("showTags")} type="checkbox" />
          </label>
          <p className="utility-muted">Diese Einstellungen werden noch nicht auf dem Server gespeichert.</p>
        </div>
      )}

      {page === "Hilfe & Support" && (
        <div className="utility-page-card utility-help-list">
          <details>
            <summary>Wie lade ich Fotos hoch?</summary>
            <p>Wähle „Fotos hinzufügen“ im Profilbereich und markiere die gewünschten Bilddateien.</p>
          </details>
          <details>
            <summary>Wie teile ich ein Album?</summary>
            <p>Öffne ein Album und verwende dort die Freigabeoptionen. In dieser Vorschau sind Freigaben Beispieldaten.</p>
          </details>
          <details>
            <summary>Wo liegen meine Fotos?</summary>
            <p>Im Servermodus werden hochgeladene Fotos auf dem verbundenen PhotoCloud-Server gespeichert.</p>
          </details>
          <a className="detail-action-button secondary" href="mailto:support@example.com">Support kontaktieren</a>
        </div>
      )}

      {page === "Abmelden" && (
        <div className="utility-page-card utility-form">
          <strong>Vorschau verlassen?</strong>
          <p className="utility-muted">
            Das Mockup verwendet keine echte Anmeldung. Dieser Schritt beendet
            nur die Demo-Ansicht und meldet dich nicht von einem Server ab.
          </p>
          <button
            className="detail-action-button danger"
            onClick={onMockLogout}
            type="button"
          >
            Vorschau verlassen
          </button>
        </div>
      )}

      {page === "Servereinstellungen" && (
        <div className="utility-page-card utility-form">
          <label>
            Maximale Fotogröße
            <select
              onChange={(event) => updateServerSetting("photoLimit", event.target.value)}
              value={serverSettings.photoLimit}
            >
              <option value="10">10 MB</option>
              <option value="25">25 MB</option>
              <option value="50">50 MB</option>
            </select>
          </label>
          <label>
            Aufbewahrung gelöschter Dateien
            <select
              onChange={(event) => updateServerSetting("retention", event.target.value)}
              value={serverSettings.retention}
            >
              <option value="unlimited">Unbegrenzt</option>
              <option value="30">30 Tage</option>
              <option value="90">90 Tage</option>
            </select>
          </label>
          <label className="utility-inline-setting">
            Wartungsmodus
            <input
              checked={serverSettings.maintenance}
              onChange={(event) => updateServerSetting("maintenance", event.target.checked)}
              type="checkbox"
            />
          </label>
          <button
            className="detail-action-button"
            onClick={() => setSaved(true)}
            type="button"
          >
            Einstellungen übernehmen
          </button>
          {saved && <p className="utility-feedback" role="status">Vorschau-Einstellungen übernommen.</p>}
          <p className="utility-muted">Diese Optionen ändern keine echte Serverkonfiguration.</p>
        </div>
      )}

      {page === "Servereinstellungen" && (
        <div className="utility-page-card utility-resource-preview">
          <strong>Aktuelle Ressourcenvorschau</strong>
          {adminResources.map((resource) => (
            <div key={resource.label}>
              <span>{resource.label}</span><span>{resource.value}</span>
              <progress aria-label={`${resource.label}: ${resource.value}`} max="100" value={resource.percent} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export { UtilityPage, pageTitles };
