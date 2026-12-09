import React, { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "./components/DashboardLayout.jsx";
import { PhotoDetail } from "./components/PhotoDetail.jsx";
import { AdminDashboard } from "./features/admin/AdminDashboard.jsx";
import { OverviewPage } from "./features/photos/OverviewPage.jsx";
import { PhotoGallery } from "./features/photos/PhotoGallery.jsx";
import { SharedAlbumsPage } from "./features/photos/SharedAlbumsPage.jsx";
import { ApiLoginPage } from "./features/auth/ApiLoginPage.jsx";
import { UtilityPage, pageTitles } from "./features/account/UtilityPage.jsx";
import { FAVORITES_FILTER_VALUE } from "./features/photos/photoFilters.js";
import { ApiError, createPhotoCloudApi } from "./services/photoCloudApi.js";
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

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() ?? "";
const API_SESSION_KEY = "airpx-photo-cloud-session";

function readApiSession() {
  if (!API_BASE_URL || typeof window === "undefined") return null;

  const storedSession = window.sessionStorage.getItem(API_SESSION_KEY);
  if (!storedSession) return null;

  let session;
  try {
    session = JSON.parse(storedSession);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    window.sessionStorage.removeItem(API_SESSION_KEY);
    return null;
  }

  if (!session || typeof session !== "object") {
    window.sessionStorage.removeItem(API_SESSION_KEY);
    return null;
  }

  const expiry = Date.parse(session.expiresAt);
  if (
    typeof session.accessToken !== "string" ||
    !session.accessToken ||
    !Number.isFinite(expiry) ||
    expiry <= Date.now()
  ) {
    window.sessionStorage.removeItem(API_SESSION_KEY);
    return null;
  }

  return session;
}

function mapApiPicture(picture) {
  const filename = picture.filename || `Foto ${picture.id}`;
  const extensionIndex = filename.lastIndexOf(".");
  return {
    id: picture.id,
    title: extensionIndex > 0 ? filename.slice(0, extensionIndex) : filename,
    filename,
    capturedAt: picture.capturedAt,
    sizeBytes: picture.size,
    mimeType: picture.mimeType,
    sha256: picture.sha256,
    tags: [],
    albumIds: null,
    date: picture.capturedAt
      ? new Date(picture.capturedAt).toLocaleDateString("de-AT")
      : "Kein Aufnahmedatum",
    image: null,
    favorite: false,
  };
}

function App() {
  const [photos, setPhotos] = useState(initialPhotos);
  const [apiSession, setApiSession] = useState(readApiSession);
  const [apiStatus, setApiStatus] = useState(
    API_BASE_URL && apiSession ? "loading" : "ready",
  );
  const [apiError, setApiError] = useState("");
  const [apiReload, setApiReload] = useState(0);
  const [utilityPage, setUtilityPage] = useState("");
  const [mockLoggedOut, setMockLoggedOut] = useState(false);
  const [profile, setProfile] = useState({
    name: "Bastian M.",
    email: "bastian@example.at",
    username: "@bastian",
  });
  const apiMode = Boolean(API_BASE_URL);
  const apiClient = useMemo(
    () =>
      apiMode
        ? createPhotoCloudApi({
            baseUrl: API_BASE_URL,
            accessToken: apiSession?.accessToken,
            tokenType: apiSession?.tokenType || "Bearer",
          })
        : null,
    [apiMode, apiSession?.accessToken, apiSession?.tokenType],
  );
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

  const handleApiLogin = async (email, password) => {
    const session = await apiClient.login(email, password);
    window.sessionStorage.setItem(API_SESSION_KEY, JSON.stringify(session));
    setPhotos([]);
    setApiSession(session);
    setApiError("");
  };

  const handleApiLogout = () => {
    window.sessionStorage.removeItem(API_SESSION_KEY);
    setApiSession(null);
    setPhotos([]);
    setSelectedPhoto(null);
    setApiStatus("ready");
  };

  useEffect(() => {
    if (!apiMode || !apiSession || !apiClient) return undefined;

    let active = true;
    const controller = new AbortController();
    setApiStatus("loading");
    setApiError("");
    apiClient
      .listPictures({ signal: controller.signal })
      .then((records) => {
        if (!active) return;
        setPhotos(records.map(mapApiPicture));
        setApiStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          handleApiLogout();
          return;
        }
        setApiError(error.message || "Fotos konnten nicht geladen werden.");
        setApiStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiClient, apiMode, apiReload, apiSession]);

  const showAllPhotos = (view = "overview") => {
    setUtilityPage("");
    setSelectedAlbum(null);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setCategoryFilter("");
    setSearch("");
    setActiveView(view);
  };

  const openSharedAlbum = (albumId) => {
    setUtilityPage("");
    setSelectedAlbum(albumId);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setCategoryFilter("");
    setSearch("");
    setActiveView("shared");
  };

  const selectAlbum = (albumId) => {
    setUtilityPage("");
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
      let blob;
      if (apiMode) {
        blob = await apiClient.loadPicture(photo.id);
      } else {
        const response = await fetch(photo.image);
        if (!response.ok) {
          throw new Error(`Image request failed: ${response.status}`);
        }
        blob = await response.blob();
      }

      const downloadUrl = URL.createObjectURL(blob);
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
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      }
      showNotice(error.message || "Foto konnte nicht heruntergeladen werden.");
    }
  };

  const handleUpload = (event) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    if (apiMode) {
      const supportedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
      const supportedFiles = files.filter((file) => supportedTypes.has(file.type));
      const unsupportedCount = files.length - supportedFiles.length;
      if (!supportedFiles.length) {
        showNotice("Der Server unterstützt JPEG-, PNG- und WebP-Bilder.");
        event.target.value = "";
        return;
      }

      void (async () => {
        let uploadedCount = 0;
        let failure;
        for (const file of supportedFiles) {
          try {
            await apiClient.uploadPicture(file);
            uploadedCount += 1;
          } catch (error) {
            failure = error;
            if (error instanceof ApiError && error.status === 401) {
              handleApiLogout();
              break;
            }
          }
        }

        if (uploadedCount) setApiReload((current) => current + 1);
        if (failure) {
          showNotice(
            `${uploadedCount} hochgeladen; Upload fehlgeschlagen: ${failure.message}`,
          );
        } else {
          showNotice(
            `${uploadedCount} ${uploadedCount === 1 ? "Foto" : "Fotos"} auf den Server hochgeladen.${unsupportedCount ? ` ${unsupportedCount} Datei(en) übersprungen.` : ""}`,
          );
        }
      })();
      event.target.value = "";
      return;
    }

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
    if (pageTitles[label]) {
      setUtilityPage(label);
      setSelectedPhoto(null);
      setSelectedAlbum(null);
      return;
    }

    showNotice(`${label} ist in dieser Vorschau noch nicht verfügbar.`);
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
  const loadApiPicture = apiMode ? apiClient.loadPicture : undefined;

  const displayedPageTitle = utilityPage ? pageTitles[utilityPage] : pageTitle;
  let page;
  if (apiMode && !apiSession) {
    return <ApiLoginPage onLogin={handleApiLogin} />;
  }
  if (!apiMode && mockLoggedOut) {
    return (
      <main className="api-login-shell">
        <section className="api-login-card">
          <p className="detail-kicker">AIRPX PHOTOCLOUD</p>
          <h1>Vorschau beendet</h1>
          <p>Du bist aus der lokalen Mockup-Vorschau abgemeldet. Es wurde keine echte Serversitzung beendet.</p>
          <button
            className="detail-action-button"
            onClick={() => {
              setMockLoggedOut(false);
              setUtilityPage("");
            }}
            type="button"
          >
            Zur Vorschau zurück
          </button>
        </section>
      </main>
    );
  }

  if (apiMode && apiStatus === "loading") {
    page = (
      <section className="api-page-state" role="status">
        Fotos werden vom Server geladen …
      </section>
    );
  } else if (apiMode && apiStatus === "error") {
    page = (
      <section className="api-page-state" role="alert">
        <strong>Serverdaten konnten nicht geladen werden.</strong>
        <span>{apiError}</span>
        <button
          className="detail-action-button"
          onClick={() => setApiReload((current) => current + 1)}
          type="button"
        >
          Erneut versuchen
        </button>
      </section>
    );
  } else if (utilityPage) {
    page = (
      <UtilityPage
        isAdmin={isAdmin}
        onBack={() => setUtilityPage("")}
        onSaveProfile={(updates) =>
          setProfile((current) => ({ ...current, ...updates }))
        }
        onMockLogout={() => setMockLoggedOut(true)}
        page={utilityPage}
        profile={profile}
      />
    );
  } else if (isAdmin) {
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
        albums={apiMode ? [] : allAlbums}
        capabilities={
          apiMode
            ? {
                canEdit: false,
                canToggleFavorite: false,
                canManageAlbums: false,
                canDelete: false,
              }
            : undefined
        }
        dimensions={photoDimensions[selectedPhoto.id]}
        loadImage={loadApiPicture}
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
        loadImage={loadApiPicture}
        onOpenPhoto={setSelectedPhoto}
        onShowAllPhotos={showAllPhotos}
        recentPhotos={recentPhotos}
        recentSharedPhotos={recentSharedPhotos}
        showSharedSection={!apiMode}
        showTags={!apiMode}
      />
    );
  } else {
    page = (
      <PhotoGallery
        albumFilter={albumFilter}
        allAlbums={apiMode ? [] : allAlbums}
        categoryFilter={categoryFilter}
        canToggleFavorite={!apiMode}
        loadImage={loadApiPicture}
        onOpenPhoto={setSelectedPhoto}
        onToggleFavorite={toggleFavorite}
        pageTitle={pageTitle}
        photoCategories={apiMode ? [] : photoCategories}
        setAlbumFilter={setAlbumFilter}
        setCategoryFilter={setCategoryFilter}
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
      onLogout={apiMode ? handleApiLogout : undefined}
      onRoleChange={(nextIsAdmin) => {
        setUtilityPage("");
        setIsAdmin(nextIsAdmin);
      }}
      onSearchChange={setSearch}
      onSelectAlbum={selectAlbum}
      onShowAllPhotos={showAllPhotos}
      onToggleAlbums={() => setAlbumsOpen((open) => !open)}
      onUpload={() => uploadInput.current?.click()}
      onUploadSelected={handleUpload}
      onUtilityAction={handleUtilityAction}
      onAdminNavigate={() => setUtilityPage("")}
      heading={utilityPage ? pageTitles[utilityPage] : undefined}
      pageTitle={displayedPageTitle}
      profileSubtitle={apiMode ? undefined : profile.username}
      profileLabel={apiMode ? "Angemeldet" : undefined}
      profileName={apiMode ? "PhotoCloud" : profile.name}
      search={search}
      selectedAlbum={selectedAlbum}
      showMockContent={!apiMode}
      showRoleSwitch={!apiMode}
      showSearch={!utilityPage}
      showAlbums={!apiMode}
      showShared={!apiMode}
      uploadAccept={apiMode ? "image/jpeg,image/png,image/webp" : "image/*"}
      uploadInput={uploadInput}
    >
      {page}
    </DashboardLayout>
  );
}

export default App;
