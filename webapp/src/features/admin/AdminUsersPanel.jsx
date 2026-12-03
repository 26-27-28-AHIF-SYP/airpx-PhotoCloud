import React from "react";
import { adminUsers } from "../../data/mockData.js";
import { AdminSection } from "../../components/AdminSection.jsx";
import { Icon } from "../../components/Icon.jsx";

function AdminUsersPanel({
  selectedAdminUser,
  setSelectedAdminUser,
  adminSort,
  onSortChange,
  adminPage,
  setAdminPage,
  pagedAdminUsers,
  adminPageSize,
}) {
  const toggleAdminSort = (key) => {
    setAdminPage(0);
    onSortChange((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <AdminSection
      badge={`${adminUsers.length} Konten`}
      className="admin-users-panel"
      description="Speicher, Mediensammlung und letzter Status"
      title="Nutzer"
    >
      {selectedAdminUser ? (
        <div className="admin-user-detail">
          <button
            className="detail-back"
            onClick={() => setSelectedAdminUser(null)}
            type="button"
          >
            <Icon name="chevron" size={16} /> Zurück zur Nutzerliste
          </button>
          <div className="admin-user-detail-heading">
            <span className={`admin-user-avatar ${selectedAdminUser.color}`}>
              {selectedAdminUser.initials}
            </span>
            <div>
              <h3>{selectedAdminUser.name}</h3>
              <span>{selectedAdminUser.email}</span>
            </div>
            <span
              className={`admin-user-status ${
                selectedAdminUser.status === "Offline"
                  ? "offline"
                  : selectedAdminUser.status === "Synchronisiert"
                    ? "syncing"
                    : ""
              }`}
            >
              {selectedAdminUser.status}
            </span>
          </div>
          <dl className="admin-user-facts">
            <div>
              <dt>Rolle</dt>
              <dd>{selectedAdminUser.role}</dd>
            </div>
            <div>
              <dt>Beigetreten</dt>
              <dd>{selectedAdminUser.joined}</dd>
            </div>
            <div>
              <dt>Letzte Aktivität</dt>
              <dd>{selectedAdminUser.lastSeen}</dd>
            </div>
            <div>
              <dt>Speicher belegt</dt>
              <dd>{selectedAdminUser.storage} GB</dd>
            </div>
            <div>
              <dt>Fotos</dt>
              <dd>{selectedAdminUser.photos.toLocaleString("de-AT")}</dd>
            </div>
            <div>
              <dt>Alben</dt>
              <dd>{selectedAdminUser.albums}</dd>
            </div>
          </dl>
          <div className="admin-user-storage">
            <span>
              <strong>Individueller Speicher</strong>
              <span>{selectedAdminUser.storage} GB von 100 GB</span>
            </span>
            <span
              className="admin-resource-track"
              role="progressbar"
              aria-valuemax="100"
              aria-valuemin="0"
              aria-valuenow={Math.round(selectedAdminUser.storage)}
            >
              <i
                className="disk"
                style={{
                  width: `${Math.min(selectedAdminUser.storage, 100)}%`,
                }}
              />
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="admin-user-columns">
            <span aria-hidden="true" />
            <button onClick={() => toggleAdminSort("name")} type="button">
              Nutzer{" "}
              {adminSort.key === "name"
                ? adminSort.direction === "asc"
                  ? "↑"
                  : "↓"
                : ""}
            </button>
            <button onClick={() => toggleAdminSort("storage")} type="button">
              Speicher{" "}
              {adminSort.key === "storage"
                ? adminSort.direction === "asc"
                  ? "↑"
                  : "↓"
                : ""}
            </button>
            <button onClick={() => toggleAdminSort("photos")} type="button">
              Fotos{" "}
              {adminSort.key === "photos"
                ? adminSort.direction === "asc"
                  ? "↑"
                  : "↓"
                : ""}
            </button>
            <button onClick={() => toggleAdminSort("lastSeen")} type="button">
              Zuletzt aktiv{" "}
              {adminSort.key === "lastSeen"
                ? adminSort.direction === "asc"
                  ? "↑"
                  : "↓"
                : ""}
            </button>
            <span>Status</span>
          </div>
          <div className="admin-user-list">
            {pagedAdminUsers.map((user) => (
              <button
                className="admin-user-row"
                key={user.id}
                onClick={() => setSelectedAdminUser(user)}
                type="button"
              >
                <span className={`admin-user-avatar ${user.color}`}>
                  {user.initials}
                </span>
                <span className="admin-user-details">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </span>
                <span className="admin-user-value">{user.storage} GB</span>
                <span className="admin-user-value">
                  {user.photos.toLocaleString("de-AT")}
                </span>
                <span className="admin-user-date">{user.lastSeen}</span>
                <span
                  className={`admin-user-status ${
                    user.status === "Offline"
                      ? "offline"
                      : user.status === "Synchronisiert"
                        ? "syncing"
                        : ""
                  }`}
                >
                  {user.status}
                </span>
              </button>
            ))}
          </div>
          <div className="admin-pagination">
            <span>
              {adminPage * adminPageSize + 1}–
              {Math.min((adminPage + 1) * adminPageSize, adminUsers.length)} von{" "}
              {adminUsers.length} Nutzern
            </span>
            <div>
              <button
                aria-label="Vorherige Seite"
                disabled={adminPage === 0}
                onClick={() => setAdminPage((page) => page - 1)}
                type="button"
              >
                ‹
              </button>
              <button
                aria-label="Nächste Seite"
                disabled={(adminPage + 1) * adminPageSize >= adminUsers.length}
                onClick={() => setAdminPage((page) => page + 1)}
                type="button"
              >
                ›
              </button>
            </div>
          </div>
        </>
      )}
    </AdminSection>
  );
}

export { AdminUsersPanel };
