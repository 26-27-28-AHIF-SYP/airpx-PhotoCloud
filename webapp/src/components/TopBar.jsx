import React from "react";
import { Icon } from "./Icon.jsx";

function TopBar({
  isAdmin,
  heading,
  pageTitle,
  search,
  onSearchChange,
  showSearch = true,
}) {
  return (
    <header className="topbar">
      <h1>{heading ?? (isAdmin ? "Admin-Dashboard" : pageTitle)}</h1>
      <div className="topbar-actions">
        {!isAdmin && showSearch && (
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
      </div>
    </header>
  );
}

export { TopBar };
