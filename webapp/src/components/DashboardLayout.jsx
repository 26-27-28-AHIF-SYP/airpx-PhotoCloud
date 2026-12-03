import React from "react";
import { ProfileSidebar } from "./ProfileSidebar.jsx";
import { Sidebar } from "./Sidebar.jsx";
import { TopBar } from "./TopBar.jsx";

function DashboardLayout({
  isAdmin,
  pageTitle,
  search,
  onSearchChange,
  onRoleChange,
  activeView,
  selectedAlbum,
  albumsOpen,
  onToggleAlbums,
  onShowAllPhotos,
  onSelectAlbum,
  onUtilityAction,
  onUpload,
  notice,
  children,
}) {
  return (
    <div className={`app-shell ${isAdmin ? "admin-mode" : ""}`}>
      {!isAdmin && (
        <Sidebar
          activeView={activeView}
          albumsOpen={albumsOpen}
          onSelectAlbum={onSelectAlbum}
          onShowAllPhotos={onShowAllPhotos}
          onToggleAlbums={onToggleAlbums}
          selectedAlbum={selectedAlbum}
        />
      )}
      <main className="main-panel" id="dashboard">
        <TopBar
          isAdmin={isAdmin}
          onRoleChange={onRoleChange}
          onSearchChange={onSearchChange}
          pageTitle={pageTitle}
          search={search}
        />
        {children}
      </main>
      <ProfileSidebar
        isAdmin={isAdmin}
        onUpload={onUpload}
        onUtilityAction={onUtilityAction}
      />
      {notice && (
        <div aria-live="polite" className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}

export { DashboardLayout };
