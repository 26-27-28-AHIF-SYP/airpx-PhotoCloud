import React from "react";
import { AdminSection } from "../../components/AdminSection.jsx";
import { Icon } from "../../components/Icon.jsx";

function AdminUsersPanel({ users, status, error }) {
  return (
    <AdminSection
      badge={`${users.length} Konten`}
      className="admin-users-panel"
      description="Konten, die auf diesem Server registriert sind"
      id="admin-users"
      title="Nutzerverwaltung"
    >
      {status === "loading" ? (
        <p role="status">Nutzer werden geladen …</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : users.length ? (
        <div className="admin-user-list">
          {users.map((user) => (
            <div className="admin-user-row" key={user.id}>
              <span className="admin-user-avatar">
                {user.username.slice(0, 1).toLocaleUpperCase("de")}
              </span>
              <span className="admin-user-details">
                <strong>{user.username}</strong>
                <span>{user.email}</span>
              </span>
              <span className="admin-user-status">{user.role}</span>
              <span className="admin-user-date">
                {new Date(user.createdAt).toLocaleDateString("de-AT")}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="shared" size={24} />
          <strong>Noch keine Nutzerkonten vorhanden</strong>
        </div>
      )}
    </AdminSection>
  );
}

export { AdminUsersPanel };
