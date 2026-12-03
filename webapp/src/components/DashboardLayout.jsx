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
  uploadInput,
  onUploadSelected,
  uploadAccept = "image/*",
  onLogout,
  showMockContent = true,
  showRoleSwitch = true,
  showAlbums = true,
  showShared = true,
  profileName,
  profileLabel,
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
          showAlbums={showAlbums}
          showShared={showShared}
        />
      )}
      <main className="main-panel" id="dashboard">
        <TopBar
          isAdmin={isAdmin}
          onRoleChange={onRoleChange}
          onSearchChange={onSearchChange}
          pageTitle={pageTitle}
          search={search}
          showRoleSwitch={showRoleSwitch}
        />
        <input
          accept={uploadAccept}
          aria-label="Fotos zum Hochladen auswählen"
          className="visually-hidden"
          multiple
          onChange={onUploadSelected}
          ref={uploadInput}
          type="file"
        />
        {children}
      </main>
      <ProfileSidebar
        isAdmin={isAdmin}
        onUpload={onUpload}
        onUtilityAction={onUtilityAction}
        onLogout={onLogout}
        showNotifications={showMockContent}
        profileName={profileName}
        profileLabel={profileLabel}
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
