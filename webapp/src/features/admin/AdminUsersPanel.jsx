import React, { useState } from "react";
import { AdminSection } from "../../components/AdminSection.jsx";
import { Icon } from "../../components/Icon.jsx";
import { Button, Input } from "../../components/ui.jsx";

function AdminUsersPanel({
  actionError,
  currentUserEmail,
  users,
  status,
  error,
  onChangeRole,
  onCreateUser,
  onDeleteUser,
}) {
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
    role: "USER",
  });
  const [isCreating, setIsCreating] = useState(false);
  const [pendingUserId, setPendingUserId] = useState(null);

  const createUser = async (event) => {
    event.preventDefault();
    setIsCreating(true);
    try {
      if (await onCreateUser(newUser)) {
        setNewUser({ username: "", email: "", password: "", role: "USER" });
      }
    } finally {
      setIsCreating(false);
    }
  };

  const changeRole = async (user, role) => {
    if (role === user.role) return;
    setPendingUserId(user.id);
    try {
      await onChangeRole(user.id, role);
    } finally {
      setPendingUserId(null);
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(
      `Nutzerkonto „${user.username}“ löschen? Das ist nur möglich, wenn keine Fotos oder Alben dazugehören.`,
    )) {
      return;
    }
    setPendingUserId(user.id);
    try {
      await onDeleteUser(user.id);
    } finally {
      setPendingUserId(null);
    }
  };

  return (
    <AdminSection
      badge={`${users.length} Konten`}
      className="admin-users-panel"
      description="Konten, die auf diesem Server registriert sind"
      id="admin-users"
      title="Nutzerverwaltung"
    >
      <form className="admin-create-user-form" onSubmit={createUser}>
        <label>
          Nutzername
          <Input
            maxLength={100}
            onChange={(event) => setNewUser((value) => ({ ...value, username: event.target.value }))}
            required
            value={newUser.username}
          />
        </label>
        <label>
          E-Mail
          <Input
            autoComplete="email"
            maxLength={100}
            onChange={(event) => setNewUser((value) => ({ ...value, email: event.target.value }))}
            required
            type="email"
            value={newUser.email}
          />
        </label>
        <label>
          Startpasswort
          <Input
            autoComplete="new-password"
            minLength={8}
            onChange={(event) => setNewUser((value) => ({ ...value, password: event.target.value }))}
            required
            type="password"
            value={newUser.password}
          />
        </label>
        <label>
          Rolle
          <Input
            as="select"
            onChange={(event) => setNewUser((value) => ({ ...value, role: event.target.value }))}
            value={newUser.role}
          >
            <option value="USER">Nutzer</option>
            <option value="ADMIN">Administrator</option>
          </Input>
        </label>
        <Button className="detail-action-button" disabled={isCreating} type="submit">
          {isCreating ? "Wird angelegt …" : "Nutzer anlegen"}
        </Button>
      </form>
      {actionError && <p className="form-error" role="alert">{actionError}</p>}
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
              <label className="admin-user-role">
                <span className="visually-hidden">Rolle für {user.username}</span>
                <select
                  disabled={
                    user.email.toLocaleLowerCase("de") === currentUserEmail.toLocaleLowerCase("de") ||
                    pendingUserId === user.id
                  }
                  onChange={(event) => void changeRole(user, event.target.value)}
                  value={user.role}
                >
                  <option value="USER">Nutzer</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </label>
              <span className="admin-user-date">
                {new Date(user.createdAt).toLocaleDateString("de-AT")}
              </span>
              <button
                aria-label={`Nutzer ${user.username} löschen`}
                className="detail-action-button danger"
                disabled={
                  user.email.toLocaleLowerCase("de") === currentUserEmail.toLocaleLowerCase("de") ||
                  pendingUserId === user.id
                }
                onClick={() => void deleteUser(user)}
                type="button"
              >
                <Icon name="trash" size={14} />
              </button>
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
