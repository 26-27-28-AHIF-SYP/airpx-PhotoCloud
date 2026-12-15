import React from "react";
import { Icon } from "../../components/Icon.jsx";

const pageTitles = {
  "Profil bearbeiten": "Profil",
  Benachrichtigungen: "Benachrichtigungen",
  "Speicher & Abo": "Speicher & Abo",
  "Geräte & Sync": "Geräte & Synchronisierung",
  Einstellungen: "Einstellungen",
  "Hilfe & Support": "Hilfe & Support",
  Servereinstellungen: "Servereinstellungen",
};

const unavailablePages = new Set([
  "Benachrichtigungen",
  "Speicher & Abo",
  "Geräte & Sync",
  "Einstellungen",
  "Hilfe & Support",
  "Servereinstellungen",
]);

function UtilityPage({ page, profile, onBack, isAdmin }) {
  return (
    <section aria-label={pageTitles[page]} className="utility-page">
      <button className="detail-back" onClick={onBack} type="button">
        <Icon name="chevron" size={16} /> Zurück zum Dashboard
      </button>
      <header className="utility-page-heading">
        <p className="detail-kicker">{isAdmin ? "SERVERVERWALTUNG" : "KONTO"}</p>
        <h2>{pageTitles[page]}</h2>
      </header>

      {page === "Profil bearbeiten" ? (
        <dl className="utility-page-card detail-metadata">
          <div>
            <dt>Nutzername</dt>
            <dd>{profile.username}</dd>
          </div>
          <div>
            <dt>E-Mail</dt>
            <dd>{profile.email}</dd>
          </div>
          <div>
            <dt>Rolle</dt>
            <dd>{profile.role}</dd>
          </div>
        </dl>
      ) : unavailablePages.has(page) ? (
        <div className="utility-page-card empty-state">
          <Icon name={isAdmin ? "settings" : "shared"} size={24} />
          <strong>Diese Funktion ist noch nicht mit dem Server verbunden</strong>
        </div>
      ) : null}
    </section>
  );
}

export { UtilityPage, pageTitles };
