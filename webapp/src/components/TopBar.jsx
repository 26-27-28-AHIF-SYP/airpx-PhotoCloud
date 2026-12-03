import React from "react";
import { Icon } from "./Icon.jsx";

function TopBar({
  isAdmin,
  pageTitle,
  search,
  onSearchChange,
  onRoleChange,
  showRoleSwitch = true,
}) {
  return (
    <header className="topbar">
      <h1>{isAdmin ? "Admin-Dashboard" : pageTitle}</h1>
      <div className="topbar-actions">
        {!isAdmin && (
          <label className="search-field">
            <Icon name="search" size={18} />
            <input
              aria-label="Fotos suchen"
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Fotos suchen"
              type="search"
              value={search}
            />
          </label>
        )}
        {showRoleSwitch && (
          <div aria-label="Dashboard-Vorschau wechseln" className="role-switch" role="group">
            <button
              aria-pressed={!isAdmin}
              className={!isAdmin ? "selected" : ""}
              onClick={() => onRoleChange(false)}
              type="button"
            >
              Nutzer
            </button>
            <button
              aria-pressed={isAdmin}
              className={isAdmin ? "selected" : ""}
              onClick={() => onRoleChange(true)}
              type="button"
            >
              Admin
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export { TopBar };
