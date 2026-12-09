import React from "react";
import { AdminSection } from "../../components/AdminSection.jsx";
import { AdminUsersPanel } from "./AdminUsersPanel.jsx";

const unavailableAdminSections = [
  ["admin-storage", "Speicher", "Speicherquoten und Speicherlimits"],
  ["admin-resources", "Serverauslastung", "Live-Metriken des Hosts"],
  ["admin-jobs", "Jobs & Synchronisierung", "Laufende Uploads und Synchronisierungen"],
  ["admin-shares", "Share-Links", "Aktive Freigaben auf diesem Server"],
];

function AdminDashboard({
  actionError,
  currentUserEmail,
  onChangeUserRole,
  onCreateUser,
  onDeleteUser,
  users,
  usersStatus,
  usersError,
}) {
  return (
    <section aria-label="Admin-Übersicht" className="admin-content">
      <div className="admin-welcome" id="admin-overview">
        <div>
          <p>SERVERVERWALTUNG</p>
          <h2>Administration</h2>
          <span>Die Nutzerliste zeigt echte Konten dieses Servers.</span>
        </div>
      </div>

      <div className="admin-overview-grid">
        <AdminUsersPanel
          actionError={actionError}
          currentUserEmail={currentUserEmail}
          error={usersError}
          onChangeRole={onChangeUserRole}
          onCreateUser={onCreateUser}
          onDeleteUser={onDeleteUser}
          status={usersStatus}
          users={users}
        />
        {unavailableAdminSections.map(([id, title, description]) => (
          <AdminSection
            className="admin-placeholder-panel"
            description={description}
            id={id}
            key={id}
            title={title}
          >
            <p className="utility-muted">
              Für diesen Bereich gibt es noch keine Backend-Daten.
            </p>
          </AdminSection>
        ))}
      </div>
    </section>
  );
}

export { AdminDashboard };
