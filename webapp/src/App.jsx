import React, { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "./components/DashboardLayout.jsx";
import { PhotoDetail } from "./components/PhotoDetail.jsx";
import { AdminDashboard } from "./features/admin/AdminDashboard.jsx";
import { OverviewPage } from "./features/photos/OverviewPage.jsx";
import { PhotoGallery } from "./features/photos/PhotoGallery.jsx";
import { SharedAlbumsPage } from "./features/photos/SharedAlbumsPage.jsx";
import { FAVORITES_FILTER_VALUE } from "./features/photos/photoFilters.js";
import { albumTree, adminUsers, initialPhotos } from "./data/mockData.js";
import { getAlbumIds, getAlbumName } from "./utils/albumUtils.js";

function App() {
  const [photos, setPhotos] = useState(initialPhotos);
  const [isAdmin, setIsAdmin] = useState(false);
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState("overview");
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [albumFilter, setAlbumFilter] = useState("");
  const [photoDimensions, setPhotoDimensions] = useState({});
  const [selectedAdminUser, setSelectedAdminUser] = useState(null);
  const [adminSort, setAdminSort] = useState({ key: "name", direction: "asc" });
  const [adminPage, setAdminPage] = useState(0);
  const [albumsOpen, setAlbumsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const uploadInput = useRef(null);
  const noticeTimeout = useRef(null);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("de");
    const selectedAlbumIds = selectedAlbum
      ? getAlbumIds(selectedAlbum, albumTree)
      : null;

    return photos.filter((photo) => {
      const searchableText = [photo.title, photo.filename, ...photo.tags]
        .join(" ")
        .toLocaleLowerCase("de");
      const matchesSearch = !query || searchableText.includes(query);
      const matchesAlbum =
        (!selectedAlbumIds || selectedAlbumIds.includes(photo.albumId)) &&
        (!albumFilter || getAlbumIds(albumFilter, albumTree).includes(photo.albumId));
      const matchesCategory =
        !categoryFilter ||
        (categoryFilter === FAVORITES_FILTER_VALUE
          ? photo.favorite
          : photo.tags.includes(categoryFilter));
      const matchesView =
        activeView === "shared" ? photo.shared : true;

      return matchesSearch && matchesAlbum && matchesCategory && matchesView;
    });
  }, [activeView, albumFilter, categoryFilter, photos, search, selectedAlbum]);

  const allAlbums = useMemo(() => {
    const flatten = (albums, depth = 0) =>
      albums.flatMap((album) => [
        { ...album, depth },
        ...flatten(album.children, depth + 1),
      ]);
    return flatten(albumTree);
  }, []);

  const photoCategories = useMemo(
    () =>
      [...new Set(photos.flatMap((photo) => photo.tags))].sort((a, b) =>
        a.localeCompare(b, "de"),
      ),
    [photos],
  );
  const sortedAdminUsers = useMemo(() => {
    const direction = adminSort.direction === "asc" ? 1 : -1;
    return [...adminUsers].sort((a, b) => {
      const sortKey = adminSort.key === "lastSeen" ? "lastSeenRank" : adminSort.key;
      const left = a[sortKey];
      const right = b[sortKey];
      const comparison =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right), "de");
      return comparison * direction;
    });
  }, [adminSort]);
  const adminPageSize = 5;
  const pagedAdminUsers = sortedAdminUsers.slice(
    adminPage * adminPageSize,
    (adminPage + 1) * adminPageSize,
  );

  useEffect(
    () => () => {
      if (noticeTimeout.current) window.clearTimeout(noticeTimeout.current);
    },
    [],
  );

  const showNotice = (message) => {
    setNotice(message);
    if (noticeTimeout.current) window.clearTimeout(noticeTimeout.current);
    noticeTimeout.current = window.setTimeout(() => setNotice(""), 3200);
  };

  const showAllPhotos = (view = "overview") => {
    setSelectedAlbum(null);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setCategoryFilter("");
    setSearch("");
    setActiveView(view);
  };

  const openSharedAlbum = (albumId) => {
    setSelectedAlbum(albumId);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setCategoryFilter("");
    setSearch("");
    setActiveView("shared");
  };

  const selectAlbum = (albumId) => {
    setSelectedAlbum(albumId);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setSearch("");
    setActiveView("overview");
  };

  const recordPhotoDimensions = (photoId, width, height) => {
    setPhotoDimensions((current) => ({
      ...current,
      [photoId]: { width, height },
    }));
  };

  const toggleFavorite = (photoId) => {
    setPhotos((current) =>
      current.map((photo) =>
        photo.id === photoId ? { ...photo, favorite: !photo.favorite } : photo,
      ),
    );
  };

  const handleUpload = (event) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    const newPhotos = files
      .filter((file) => file.type.startsWith("image/"))
      .map((file, index) => ({
        id: Date.now() + index,
        title: file.name.replace(/\.[^.]+$/, ""),
        filename: file.name,
        capturedAt: null,
        sizeBytes: file.size,
        mimeType: file.type || "image/*",
        sha256: null,
        tags: [],
        albumId: "everyday",
        date: "Gerade eben",
        image: URL.createObjectURL(file),
        favorite: false,
      }));

    if (!newPhotos.length) {
      showNotice("Bitte wähle eine Bilddatei aus.");
    } else {
      setPhotos((current) => [...newPhotos, ...current]);
      showAllPhotos();
      showNotice(
        `${newPhotos.length} ${newPhotos.length === 1 ? "Foto" : "Fotos"} lokal hinzugefügt.`,
      );
    }

    event.target.value = "";
  };

  const handleUtilityAction = (label) => {
    showNotice(
      label === "Benachrichtigungen"
        ? "Du bist auf dem neuesten Stand."
        : `${label} ist in dieser Dashboard-Vorschau noch nicht verbunden.`,
    );
  };

  const pageTitle = selectedPhoto
    ? selectedPhoto.title
    : selectedAlbum
      ? getAlbumName(selectedAlbum, albumTree)
      : search.trim()
        ? "Suchergebnisse"
        : categoryFilter === FAVORITES_FILTER_VALUE
          ? "Favoriten"
          : activeView === "overview"
            ? "Übersicht"
            : activeView === "shared"
              ? selectedAlbum
                ? getAlbumName(selectedAlbum, albumTree)
                : "Geteilte Alben"
              : "Alle Fotos";

  const showOverview =
    activeView === "overview" &&
    !selectedAlbum &&
    !search.trim() &&
    !categoryFilter &&
    !albumFilter &&
    !selectedPhoto;
  const recentPhotos = photos.slice(0, 4);
  const recentSharedPhotos = photos.filter((photo) => photo.shared).slice(0, 3);

  let page;
  if (isAdmin) {
    page = (
      <AdminDashboard
        adminPage={adminPage}
        adminPageSize={adminPageSize}
        adminSort={adminSort}
        onSortChange={setAdminSort}
        pagedAdminUsers={pagedAdminUsers}
        selectedAdminUser={selectedAdminUser}
        setAdminPage={setAdminPage}
        setSelectedAdminUser={setSelectedAdminUser}
      />
    );
  } else if (selectedPhoto) {
    page = (
      <PhotoDetail
        dimensions={photoDimensions[selectedPhoto.id]}
        onBack={() => setSelectedPhoto(null)}
        onDimensions={(width, height) =>
          recordPhotoDimensions(selectedPhoto.id, width, height)
        }
        photo={selectedPhoto}
      />
    );
  } else if (
    activeView === "shared" &&
    !selectedAlbum &&
    !search.trim() &&
    !categoryFilter &&
    !albumFilter
  ) {
    page = <SharedAlbumsPage onOpenAlbum={openSharedAlbum} />;
  } else if (showOverview) {
    page = (
      <OverviewPage
        onOpenPhoto={setSelectedPhoto}
        onShowAllPhotos={showAllPhotos}
        recentPhotos={recentPhotos}
        recentSharedPhotos={recentSharedPhotos}
      />
    );
  } else {
    page = (
      <PhotoGallery
        albumFilter={albumFilter}
        allAlbums={allAlbums}
        categoryFilter={categoryFilter}
        onOpenPhoto={setSelectedPhoto}
        onToggleFavorite={toggleFavorite}
        onUpload={handleUpload}
        pageTitle={pageTitle}
        photoCategories={photoCategories}
        setAlbumFilter={setAlbumFilter}
        setCategoryFilter={setCategoryFilter}
        uploadInput={uploadInput}
        visiblePhotos={visiblePhotos}
      />
    );
  }

  return (
    <DashboardLayout
      activeView={activeView}
      albumsOpen={albumsOpen}
      isAdmin={isAdmin}
      notice={notice}
      onRoleChange={setIsAdmin}
      onSearchChange={setSearch}
      onSelectAlbum={selectAlbum}
      onShowAllPhotos={showAllPhotos}
      onToggleAlbums={() => setAlbumsOpen((open) => !open)}
      onUpload={() => uploadInput.current?.click()}
      onUtilityAction={handleUtilityAction}
      pageTitle={pageTitle}
      search={search}
      selectedAlbum={selectedAlbum}
    >
      {page}
    </DashboardLayout>
  );
}

export default App;
