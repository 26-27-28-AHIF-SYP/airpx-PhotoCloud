import React, { useState } from "react";
import { Icon } from "./Icon.jsx";

const utilityActions = [
  { label: "Benachrichtigungen", icon: "bell" },
  { label: "Speicher & Abo", icon: "storage" },
  { label: "Geräte & Sync", icon: "devices" },
  { label: "Einstellungen", icon: "settings" },
  { label: "Hilfe & Support", icon: "help" },
  { label: "Fotos hinzufügen", icon: "upload", upload: true },
];

function ProfileSidebar({
  hasAdminAccess,
  isAdmin,
  onShowAdminDashboard,
  onUtilityAction,
  onShowUserDashboard,
  onUpload,
  onLogout,
  profileName,
  profileLabel,
  profileSubtitle,
}) {
  const [activeAdminSection, setActiveAdminSection] = useState("admin-overview");

  return (
    <aside
      aria-label={isAdmin ? "Administratorprofil und Verwaltung" : "Profil und seltene Aktionen"}
      className={`right-panel ${isAdmin ? "admin-right-panel" : ""}`}
    >
      <section className={`profile-card ${isAdmin ? "admin-profile-card" : ""}`}>
        <div className="profile-cover">
          <span className="profile-avatar">{profileName?.slice(0, 1).toLocaleUpperCase("de") || "?"}</span>
          <button
            aria-label="Profil bearbeiten"
            className="profile-edit"
            onClick={() => onUtilityAction("Profil bearbeiten")}
            type="button"
          >
            <Icon name="edit" size={15} />
          </button>
        </div>
        <div className="profile-info">
          <h2>{profileName}</h2>
          <span>{profileLabel ?? profileSubtitle ?? (isAdmin ? "Administrator" : "@bastian")}</span>
        </div>
      </section>

      {!isAdmin && (
        <button
          aria-label="Benachrichtigungen öffnen"
          className="notification-card notification-card-button"
          onClick={() => onUtilityAction("Benachrichtigungen")}
          type="button"
        >
          <span className="notification-card-icon">
            <Icon name="bell" size={18} />
          </span>
          <span className="notification-card-copy">
            <strong>Benachrichtigungen</strong>
            <span>Noch nicht mit dem Server verbunden.</span>
          </span>
        </button>
      )}

      {isAdmin ? (
        <>
          <section aria-label="Systemstatus" className="admin-status-card">
            <span className="admin-status-indicator" />
            <span>
              <strong>Administrator</strong>
              <small>Angemeldete Rolle</small>
            </span>
          </section>
          <section className="utility-section admin-utility-section">
            <h2>Serververwaltung</h2>
            <nav aria-label="Serververwaltung" className="utility-nav">
              <button
                className="utility-item"
                onClick={onShowUserDashboard}
                type="button"
              >
                <Icon name="home" size={18} />
                <span>Meine PhotoCloud</span>
                <Icon className="utility-chevron" name="chevron" size={15} />
              </button>
              {[
                ["admin-overview", "Übersicht", "home"],
                ["admin-users", "Nutzerverwaltung", "shared"],
                ["admin-storage", "Speicher", "storage"],
                ["admin-resources", "Serverauslastung", "devices"],
                ["admin-jobs", "Jobs & Synchronisierung", "upload"],
                ["admin-shares", "Share-Links", "albums"],
              ].map(([sectionId, label, icon]) => (
                <a
                  aria-current={activeAdminSection === sectionId ? "page" : undefined}
                  className={`utility-item ${activeAdminSection === sectionId ? "active" : ""}`}
                  href={`#${sectionId}`}
                  key={sectionId}
                  onClick={() => setActiveAdminSection(sectionId)}
                >
                  <Icon name={icon} size={18} />
                  <span>{label}</span>
                  <Icon className="utility-chevron" name="chevron" size={15} />
                </a>
              ))}
              <button
                className="utility-item"
                onClick={() => onUtilityAction("Servereinstellungen")}
                type="button"
              >
                <Icon name="settings" size={18} />
                <span>Servereinstellungen</span>
                <Icon className="utility-chevron" name="chevron" size={15} />
              </button>
            </nav>
          </section>
        </>
      ) : (
        <>
          {hasAdminAccess && (
            <section className="utility-section">
              <h2>Serververwaltung</h2>
              <nav aria-label="Serververwaltung" className="utility-nav">
                <button
                  className="utility-item"
                  onClick={onShowAdminDashboard}
                  type="button"
                >
                  <Icon name="settings" size={18} />
                  <span>Administration</span>
                  <Icon className="utility-chevron" name="chevron" size={15} />
                </button>
              </nav>
            </section>
          )}
          <section className="utility-section">
            <h2>Weitere Optionen</h2>
            <nav aria-label="Weitere Optionen" className="utility-nav">
              {utilityActions.map((action) => (
                <button
                  className="utility-item"
                  key={action.label}
                  onClick={() => (action.upload ? onUpload() : onUtilityAction(action.label))}
                  type="button"
                >
                  <Icon name={action.icon} size={18} />
                  <span>{action.label}</span>
                  <Icon className="utility-chevron" name="chevron" size={15} />
                </button>
              ))}
            </nav>
          </section>
        </>
      )}

      <button
        className="logout-button"
        onClick={onLogout}
        type="button"
      >
        <Icon name="logout" size={17} />
        Abmelden
      </button>
    </aside>
  );
}

export { ProfileSidebar };
