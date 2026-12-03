import React, { useEffect, useState } from "react";
import { AdminSection } from "../../components/AdminSection.jsx";
import { Icon } from "../../components/Icon.jsx";

function AdminUsersPanel({
  adminUsers,
  selectedAdminUser,
  setSelectedAdminUser,
  adminSort,
  onSortChange,
  adminPage,
  setAdminPage,
  pagedAdminUsers,
  adminPageSize,
  onUpdateUser,
  onDeleteUser,
}) {
  const [storageLimitDraft, setStorageLimitDraft] = useState("");
  const [storageLimitError, setStorageLimitError] = useState("");

  useEffect(() => {
    setStorageLimitDraft(
      selectedAdminUser ? String(selectedAdminUser.storageLimit) : "",
    );
    setStorageLimitError("");
  }, [selectedAdminUser?.id, selectedAdminUser?.storageLimit]);

  const toggleAdminSort = (key) => {
    setAdminPage(0);
    onSortChange((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const saveStorageLimit = (event) => {
    event.preventDefault();
    const storageLimit = Number(storageLimitDraft);
    if (
      !Number.isFinite(storageLimit) ||
      storageLimit < selectedAdminUser.storage ||
      storageLimit <= 0
    ) {
      setStorageLimitError(
        `Das Limit muss mindestens ${selectedAdminUser.storage} GB betragen.`,
      );
      return;
    }

    onUpdateUser(selectedAdminUser.id, { storageLimit });
    setStorageLimitError("");
  };

  const userStatusLabel = (user) =>
    user.isSuspended ? "Gesperrt" : user.status;
  const userStatusClass = (user) =>
    user.isSuspended || user.status === "Offline"
      ? "offline"
      : user.status === "Synchronisiert"
        ? "syncing"
        : "";

  return (
    <AdminSection
      badge={`${adminUsers.length} Konten`}
      className="admin-users-panel"
      description="Speicher, Mediensammlung und letzter Status"
      id="admin-users"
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
              className={`admin-user-status ${userStatusClass(selectedAdminUser)}`}
            >
              {userStatusLabel(selectedAdminUser)}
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
              <span>
                {selectedAdminUser.storage} GB von {selectedAdminUser.storageLimit} GB
              </span>
            </span>
            <span
              className="admin-resource-track"
              role="progressbar"
              aria-valuemax={selectedAdminUser.storageLimit}
              aria-valuemin="0"
              aria-valuenow={Math.round(selectedAdminUser.storage)}
            >
              <i
                className="disk"
                style={{
                  width: `${Math.min(
                    (selectedAdminUser.storage / selectedAdminUser.storageLimit) *
                      100,
                    100,
                  )}%`,
                }}
              />
            </span>
          </div>
          <div className="admin-user-actions">
            <label>
              <span>Rolle</span>
              <select
                onChange={(event) =>
                  onUpdateUser(selectedAdminUser.id, {
                    role: event.target.value,
                  })
                }
                value={selectedAdminUser.role}
              >
                <option value="Nutzer">Nutzer</option>
                <option value="Admin">Admin</option>
              </select>
            </label>
            <form onSubmit={saveStorageLimit}>
              <label htmlFor="admin-storage-limit">Speicherlimit (GB)</label>
              <div>
                <input
                  id="admin-storage-limit"
                  min={selectedAdminUser.storage}
                  onChange={(event) =>
                    setStorageLimitDraft(event.target.value)
                  }
                  step="0.1"
                  type="number"
                  value={storageLimitDraft}
                />
                <button className="detail-action-button" type="submit">
                  Speichern
                </button>
              </div>
              {storageLimitError && (
                <span className="form-error" role="alert">
                  {storageLimitError}
                </span>
              )}
            </form>
            <button
              className="detail-action-button secondary"
              onClick={() =>
                onUpdateUser(selectedAdminUser.id, {
                  isSuspended: !selectedAdminUser.isSuspended,
                })
              }
              type="button"
            >
              {selectedAdminUser.isSuspended
                ? "Nutzer reaktivieren"
                : "Nutzer sperren"}
            </button>
            <button
              className="detail-action-button danger"
              onClick={() => onDeleteUser(selectedAdminUser.id)}
              type="button"
            >
              Nutzer löschen
            </button>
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
                  className={`admin-user-status ${userStatusClass(user)}`}
                >
                  {userStatusLabel(user)}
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
