import React from "react";
import { ProfileSidebar } from "./ProfileSidebar.jsx";
import { Sidebar } from "./Sidebar.jsx";
import { TopBar } from "./TopBar.jsx";
import { PageTransition } from "./PageTransition.jsx";

function DashboardLayout({
  isAdmin,
  isAdminView,
  heading,
  pageTitle,
  search,
  onSearchChange,
  selectedAlbum,
  albums,
  albumsLoading,
  albumsOpen,
  onToggleAlbums,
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
  pageKey,
  overlay,
  children,
}) {
  return (
    <div className={`app-shell ${isAdminView ? "admin-mode" : ""}`}>
      {!isAdminView && (
        <Sidebar
          albumsOpen={albumsOpen}
          albums={albums}
          albumsLoading={albumsLoading}
          onCreateAlbum={onCreateAlbum}
          onDeleteAlbum={onDeleteAlbum}
          onSelectAlbum={onSelectAlbum}
          onToggleAlbums={onToggleAlbums}
          selectedAlbum={selectedAlbum}
        />
      )}
      <main className="main-panel" id="main-content">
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
        <PageTransition className="dashboard-page-transition" transitionKey={pageKey}>
          {children}
        </PageTransition>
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
      {overlay}
      {notice && (
        <div aria-live="polite" className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}

export { DashboardLayout };
