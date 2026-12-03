import React, { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "./components/DashboardLayout.jsx";
import { PhotoDetail } from "./components/PhotoDetail.jsx";
import { AdminDashboard } from "./features/admin/AdminDashboard.jsx";
import { OverviewPage } from "./features/photos/OverviewPage.jsx";
import { PhotoGallery } from "./features/photos/PhotoGallery.jsx";
import { SharedAlbumsPage } from "./features/photos/SharedAlbumsPage.jsx";
import { FAVORITES_FILTER_VALUE } from "./features/photos/photoFilters.js";
import {
  albumTree,
  adminUsers as initialAdminUsers,
  initialPhotos,
} from "./data/mockData.js";
import {
  getAlbumIds,
  getAlbumName,
  NO_ALBUM_TARGET,
} from "./utils/albumUtils.js";

function App() {
  const [photos, setPhotos] = useState(initialPhotos);
  const [adminUsers, setAdminUsers] = useState(() =>
    initialAdminUsers.map((user) => ({
      ...user,
      storageLimit: 100,
      isSuspended: false,
    })),
  );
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
        (!selectedAlbumIds ||
          photo.albumIds.some((albumId) => selectedAlbumIds.includes(albumId))) &&
        (!albumFilter ||
          getAlbumIds(albumFilter, albumTree).some((albumId) =>
            photo.albumIds.includes(albumId),
          ));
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
  }, [adminSort, adminUsers]);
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

  const updatePhoto = (photoId, updates) => {
    setPhotos((current) =>
      current.map((photo) =>
        photo.id === photoId ? { ...photo, ...updates } : photo,
      ),
    );
    setSelectedPhoto((current) =>
      current?.id === photoId ? { ...current, ...updates } : current,
    );
  };

  const updatePhotoTitle = (photoId, title) => {
    const photo = photos.find((candidate) => candidate.id === photoId);
    if (!photo) return;

    const extensionIndex = photo.filename.lastIndexOf(".");
    const extension =
      extensionIndex > 0 ? photo.filename.slice(extensionIndex) : "";
    updatePhoto(photoId, {
      title,
      filename: `${title}${extension}`,
    });
  };

  const placePhotoInAlbum = (photoId, targetAlbumId, operation) => {
    const photo = photos.find((candidate) => candidate.id === photoId);
    if (!photo || !targetAlbumId) return;

    if (operation === "copy") {
      if (targetAlbumId === NO_ALBUM_TARGET) {
        showNotice("Fotos ohne Album können nicht kopiert werden.");
        return;
      }

      const targetAlbumIds = getAlbumIds(targetAlbumId, albumTree);
      if (!targetAlbumIds.length) {
        showNotice("Das ausgewählte Album wurde nicht gefunden.");
        return;
      }
      if (photo.albumIds.some((albumId) => targetAlbumIds.includes(albumId))) {
        showNotice("Das Foto ist bereits in diesem Album.");
        return;
      }

      updatePhoto(photoId, {
        albumIds: [...photo.albumIds, targetAlbumId],
      });
      showNotice(`Foto in „${getAlbumName(targetAlbumId, albumTree)}“ kopiert.`);
      return;
    }

    if (operation !== "move") {
      showNotice("Die Albumaktion ist ungültig.");
      return;
    }

    if (targetAlbumId === NO_ALBUM_TARGET) {
      updatePhoto(photoId, { albumIds: [] });
      showNotice("Foto in „Fotos“ verschoben.");
      return;
    }

    if (!getAlbumName(targetAlbumId, albumTree)) {
      showNotice("Das ausgewählte Album wurde nicht gefunden.");
      return;
    }

    updatePhoto(photoId, { albumIds: [targetAlbumId] });
    showNotice(`Foto nach „${getAlbumName(targetAlbumId, albumTree)}“ verschoben.`);
  };

  const toggleFavorite = (photoId) => {
    const photo = photos.find((candidate) => candidate.id === photoId);
    if (photo) updatePhoto(photoId, { favorite: !photo.favorite });
  };

  const deletePhoto = (photoId) => {
    const photo = photos.find((candidate) => candidate.id === photoId);
    if (
      !photo ||
      !window.confirm(`Foto „${photo.title}“ aus der Vorschau entfernen?`)
    ) {
      return;
    }

    if (photo.image.startsWith("blob:")) URL.revokeObjectURL(photo.image);
    setPhotos((current) =>
      current.filter((candidate) => candidate.id !== photoId),
    );
    setSelectedPhoto(null);
    showNotice("Foto aus der Vorschau entfernt.");
  };

  const updateAdminUser = (userId, updates) => {
    setAdminUsers((current) =>
      current.map((user) =>
        user.id === userId ? { ...user, ...updates } : user,
      ),
    );
    setSelectedAdminUser((current) =>
      current?.id === userId ? { ...current, ...updates } : current,
    );
    showNotice("Nutzerdaten in der Vorschau aktualisiert.");
  };

  const deleteAdminUser = (userId) => {
    const user = adminUsers.find((candidate) => candidate.id === userId);
    if (
      !user ||
      !window.confirm(`Nutzer „${user.name}“ aus der Vorschau entfernen?`)
    ) {
      return;
    }

    const lastPage = Math.max(
      0,
      Math.ceil((adminUsers.length - 1) / adminPageSize) - 1,
    );
    setAdminUsers((current) =>
      current.filter((candidate) => candidate.id !== userId),
    );
    setSelectedAdminUser(null);
    setAdminPage((current) => Math.min(current, lastPage));
    showNotice("Nutzer aus der Vorschau entfernt.");
  };

  const downloadPhoto = async (photo) => {
    try {
      const response = await fetch(photo.image);
      if (!response.ok) {
        throw new Error(`Image request failed: ${response.status}`);
      }

      const downloadUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = photo.filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      showNotice("Download gestartet.");
    } catch (error) {
      console.error("Could not download photo.", error);
      showNotice("Foto konnte nicht heruntergeladen werden.");
    }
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
        albumIds: ["everyday"],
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
        adminUserCount={adminUsers.length}
        adminUsers={adminUsers}
        adminSort={adminSort}
        onDeleteUser={deleteAdminUser}
        onSortChange={setAdminSort}
        onUpdateUser={updateAdminUser}
        pagedAdminUsers={pagedAdminUsers}
        selectedAdminUser={selectedAdminUser}
        setAdminPage={setAdminPage}
        setSelectedAdminUser={setSelectedAdminUser}
      />
    );
  } else if (selectedPhoto) {
    page = (
      <PhotoDetail
        albums={allAlbums}
        dimensions={photoDimensions[selectedPhoto.id]}
        onBack={() => setSelectedPhoto(null)}
        onPlaceInAlbum={(targetAlbumId, operation) =>
          placePhotoInAlbum(selectedPhoto.id, targetAlbumId, operation)
        }
        onDelete={() => deletePhoto(selectedPhoto.id)}
        onDownload={() => downloadPhoto(selectedPhoto)}
        onDimensions={(width, height) =>
          recordPhotoDimensions(selectedPhoto.id, width, height)
        }
        onToggleFavorite={() => toggleFavorite(selectedPhoto.id)}
        onUpdateTitle={(title) => updatePhotoTitle(selectedPhoto.id, title)}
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
