import React from "react";
import { ProfileSidebar } from "./ProfileSidebar.jsx";
import { Sidebar } from "./Sidebar.jsx";
import { TopBar } from "./TopBar.jsx";

function DashboardLayout({
  isAdmin,
  isAdminView,
  heading,
  pageTitle,
  search,
  onSearchChange,
  activeView,
  selectedAlbum,
  albums,
  albumsLoading,
  albumsOpen,
  onToggleAlbums,
  onShowAllPhotos,
  onCreateAlbum,
  onDeleteAlbum,
  onSelectAlbum,
  onShowAdminDashboard,
  onShowUserDashboard,
  onUtilityAction,
  onUpload,
  uploadInput,
  onUploadSelected,
  uploadAccept = "image/*",
  onLogout,
  showSearch = true,
  profileName,
  profileLabel,
  profileSubtitle,
  notice,
  children,
}) {
  return (
    <div className={`app-shell ${isAdminView ? "admin-mode" : ""}`}>
      {!isAdminView && (
        <Sidebar
          activeView={activeView}
          albumsOpen={albumsOpen}
          albums={albums}
          albumsLoading={albumsLoading}
          onCreateAlbum={onCreateAlbum}
          onDeleteAlbum={onDeleteAlbum}
          onSelectAlbum={onSelectAlbum}
          onShowAllPhotos={onShowAllPhotos}
          onToggleAlbums={onToggleAlbums}
          selectedAlbum={selectedAlbum}
        />
      )}
      <main className="main-panel" id="dashboard">
        <TopBar
          isAdmin={isAdminView}
          heading={heading}
          onSearchChange={onSearchChange}
          pageTitle={pageTitle}
          search={search}
          showSearch={showSearch}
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
        hasAdminAccess={isAdmin}
        isAdmin={isAdminView}
        onShowAdminDashboard={onShowAdminDashboard}
        onShowUserDashboard={onShowUserDashboard}
        onUpload={onUpload}
        onUtilityAction={onUtilityAction}
        onLogout={onLogout}
        profileName={profileName}
        profileLabel={profileLabel}
        profileSubtitle={profileSubtitle}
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
