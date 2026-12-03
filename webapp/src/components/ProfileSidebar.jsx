import React from "react";
import { Icon } from "./Icon.jsx";
import { latestNotification, utilityActions } from "../data/mockData.js";

function ProfileSidebar({ isAdmin, onUtilityAction, onUpload }) {
  return (
    <aside
      aria-label="Profil und seltene Aktionen"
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
          <h2>Bastian M.</h2>
          <span>{isAdmin ? "Administrator" : "@bastian"}</span>
        </div>
      </section>

      {!isAdmin && (
        <section aria-label="Benachrichtigungen" className="notification-card">
          <div className="notification-card-icon">
            <Icon name="bell" size={18} />
            {latestNotification && <span />}
          </div>
          <div className="notification-card-copy">
            <strong>Benachrichtigungen</strong>
            {latestNotification ? (
              <>
                <span>{latestNotification.title}</span>
                <span className="notification-detail">{latestNotification.detail}</span>
              </>
            ) : (
              <span>Alles auf dem neuesten Stand.</span>
            )}
          </div>
        </section>
      )}

      {isAdmin ? (
        <section aria-label="Systemstatus" className="admin-status-card">
          <span className="admin-status-indicator" />
          <span>
            <strong>Systemstatus</strong>
            <small>Alle Dienste aktiv</small>
          </span>
        </section>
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
        onClick={() => onUtilityAction("Abmelden")}
        type="button"
      >
        <Icon name="logout" size={17} />
        Abmelden
      </button>
    </aside>
  );
}

export { ProfileSidebar };
