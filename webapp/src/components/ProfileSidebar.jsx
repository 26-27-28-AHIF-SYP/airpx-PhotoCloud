import React, { useState } from "react";
import { Icon } from "./Icon.jsx";
import { latestNotification, utilityActions } from "../data/mockData.js";

function ProfileSidebar({
  isAdmin,
  onUtilityAction,
  onUpload,
  onLogout,
  showNotifications = true,
  profileName = "Bastian M.",
  profileLabel,
  profileSubtitle,
  onAdminNavigate,
}) {
  const [activeAdminSection, setActiveAdminSection] = useState("admin-overview");

  return (
    <aside
      aria-label={isAdmin ? "Administratorprofil und Verwaltung" : "Profil und seltene Aktionen"}
      className={`right-panel ${isAdmin ? "admin-right-panel" : ""}`}
    >
      <section className={`profile-card ${isAdmin ? "admin-profile-card" : ""}`}>
        <div className="profile-cover">
          <span className="profile-avatar">{isAdmin ? "A" : "S"}</span>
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

      {!isAdmin && showNotifications && (
        <button
          aria-label="Benachrichtigungen öffnen"
          className="notification-card notification-card-button"
          onClick={() => onUtilityAction("Benachrichtigungen")}
          type="button"
        >
          <span className="notification-card-icon">
            <Icon name="bell" size={18} />
            {latestNotification && <span />}
          </span>
          <span className="notification-card-copy">
            <strong>Benachrichtigungen</strong>
            {latestNotification ? (
              <>
                <span>{latestNotification.title}</span>
                <span className="notification-detail">{latestNotification.detail}</span>
              </>
            ) : (
              <span>Alles auf dem neuesten Stand.</span>
            )}
          </span>
        </button>
      )}

      {isAdmin ? (
        <>
          <section aria-label="Systemstatus" className="admin-status-card">
            <span className="admin-status-indicator" />
            <span>
              <strong>Systemstatus</strong>
              <small>Alle Dienste aktiv</small>
            </span>
          </section>
          <section className="utility-section admin-utility-section">
            <h2>Serververwaltung</h2>
            <nav aria-label="Serververwaltung" className="utility-nav">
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
                  onClick={() => {
                    setActiveAdminSection(sectionId);
                    onAdminNavigate?.();
                  }}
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
      )}

      <button
        className="logout-button"
        onClick={onLogout ?? (() => onUtilityAction("Abmelden"))}
        type="button"
      >
        <Icon name="logout" size={17} />
        Abmelden
      </button>
    </aside>
  );
}

export { ProfileSidebar };
