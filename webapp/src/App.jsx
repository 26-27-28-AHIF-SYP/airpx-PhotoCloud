import HomePage from "./home/HomePage.jsx";
import RegisterPage from "./home/RegisterPage.jsx";
import GettingStartedPage from "./home/GettingStartedPage.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DashboardLayout } from "./components/DashboardLayout.jsx";
import { AlbumManagementDialog } from "./components/AlbumManagementDialog.jsx";
import { PhotoDetail } from "./components/PhotoDetail.jsx";
import { AdminDashboard } from "./features/admin/AdminDashboard.jsx";
import { OverviewPage } from "./features/photos/OverviewPage.jsx";
import { PhotoGallery } from "./features/photos/PhotoGallery.jsx";
import { SharedAlbumsPage } from "./features/photos/SharedAlbumsPage.jsx";
import { ApiLoginPage } from "./features/auth/ApiLoginPage.jsx";
import { UtilityPage, pageTitles } from "./features/account/UtilityPage.jsx";
import { AppLayout } from "./components/AppLayout.jsx";
import { ApiError, createPhotoCloudApi } from "./services/photoCloudApi.js";
import { getAlbumName, NO_ALBUM_TARGET } from "./utils/albumUtils.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() || "/api";
const API_SESSION_KEY = "airpx-photo-cloud-session";
const UI_THEME_KEY = "airpx-photo-cloud-theme";

function readTheme() {
  if (typeof document !== "undefined" && document.documentElement.dataset.theme) {
    return document.documentElement.dataset.theme;
  }
  try {
    return window.localStorage.getItem(UI_THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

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

  const expiry = Date.parse(session?.expiresAt);
  if (
    !session ||
    typeof session !== "object" ||
    typeof session.accessToken !== "string" ||
    !session.accessToken ||
    typeof session.username !== "string" ||
    typeof session.email !== "string" ||
    !["USER", "ADMIN"].includes(session.role) ||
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
    albumIds: Array.isArray(picture.albumIds) ? picture.albumIds.map(String) : null,
    date: picture.capturedAt
      ? new Date(picture.capturedAt).toLocaleDateString("de-AT")
      : "Kein Aufnahmedatum",
    image: null,
    favorite: false,
  };
}

function mapApiAlbum(album) {
  return {
    id: String(album.id),
    name: album.name,
    depth: 0,
    children: Array.isArray(album.children) ? album.children.map(mapApiAlbum) : [],
  };
}

function flattenAlbums(albums, depth = 0) {
  return albums.flatMap((album) => [
    { ...album, depth },
    ...flattenAlbums(album.children, depth + 1),
  ]);
}

function App() {
  const reduceMotion = useReducedMotion();
  const [pathname, setPathname] = useState(() => window.location.pathname.replace(/\/$/, "") || "/");
  const [theme, setTheme] = useState(readTheme);
  const [apiSession, setApiSession] = useState(readApiSession);
  const [apiStatus, setApiStatus] = useState(apiSession ? "loading" : "ready");
  const [apiError, setApiError] = useState("");
  const [apiReload, setApiReload] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStatus, setAdminStatus] = useState("idle");
  const [adminError, setAdminError] = useState("");
  const [adminActionError, setAdminActionError] = useState("");
  const [albumDialog, setAlbumDialog] = useState(null);
  const [utilityPage, setUtilityPage] = useState("");
  const [dashboardMode, setDashboardMode] = useState("user");
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState("overview");
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [albumFilter, setAlbumFilter] = useState("");
  const [photoDimensions, setPhotoDimensions] = useState({});
  const [albumsOpen, setAlbumsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploadItems, setUploadItems] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState("");
  const uploadInput = useRef(null);
  const noticeTimeout = useRef(null);
  const isAdmin = apiSession?.role === "ADMIN";
  const isAdminView = isAdmin && dashboardMode === "admin";

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname.replace(/\/$/, "") || "/");
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      theme === "dark" ? "#191614" : "#fffaf7",
    );
    try {
      window.localStorage.setItem(UI_THEME_KEY, theme);
    } catch {
      // Keep the selected theme for this page when browser storage is unavailable.
    }
  }, [theme]);

  const apiClient = useMemo(
    () =>
      API_BASE_URL
        ? createPhotoCloudApi({
            baseUrl: API_BASE_URL,
            accessToken: apiSession?.accessToken,
            tokenType: apiSession?.tokenType || "Bearer",
          })
        : null,
    [apiSession?.accessToken, apiSession?.tokenType],
  );
  const flatAlbums = useMemo(() => flattenAlbums(albums), [albums]);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("de");
    return photos.filter((photo) => {
      const matchesSearch = [photo.title, photo.filename, ...photo.tags]
        .join(" ")
        .toLocaleLowerCase("de")
        .includes(query);
      const matchesAlbum =
        (!selectedAlbum || (photo.albumIds ?? []).includes(String(selectedAlbum))) &&
        (!albumFilter || (photo.albumIds ?? []).includes(String(albumFilter)));
      return matchesSearch && matchesAlbum && activeView !== "shared";
    });
  }, [activeView, albumFilter, photos, search, selectedAlbum]);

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
    if (!apiClient) return;
    const session = await apiClient.login(email, password);
    window.sessionStorage.setItem(API_SESSION_KEY, JSON.stringify(session));
    window.history.replaceState({}, "", "/");
    setPathname("/");
    setApiSession(session);
    setDashboardMode("user");
    setApiStatus("loading");
    setApiError("");
  };

  const handleApiRegister = async (username, email, password) => {
    if (!apiClient) return;
    await apiClient.register(username, email, password);
  };

  const handleApiLogout = () => {
    window.sessionStorage.removeItem(API_SESSION_KEY);
    setApiSession(null);
    setPhotos([]);
    setAlbums([]);
    setAdminUsers([]);
    setAdminActionError("");
    setAlbumDialog(null);
    setSelectedPhoto(null);
    setSelectedAlbum(null);
    setDashboardMode("user");
    setUtilityPage("");
    setApiStatus("ready");
  };

  useEffect(() => {
    if (!apiSession || !apiClient) return undefined;

    let active = true;
    const controller = new AbortController();
    setApiStatus("loading");
    setApiError("");
    Promise.all([
      apiClient.listPictures({ signal: controller.signal }),
      apiClient.listAlbums({ signal: controller.signal }),
    ])
      .then(([pictureRecords, albumRecords]) => {
        if (!active) return;
        setPhotos(pictureRecords.map(mapApiPicture));
        setAlbums(albumRecords.map(mapApiAlbum));
        setApiStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          handleApiLogout();
          return;
        }
        setApiError(error.message || "Serverdaten konnten nicht geladen werden.");
        setApiStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiClient, apiReload, apiSession]);

  useEffect(() => {
    if (!isAdmin || !apiClient) {
      setAdminUsers([]);
      setAdminStatus("idle");
      setAdminError("");
      return undefined;
    }

    let active = true;
    setAdminStatus("loading");
    setAdminError("");
    apiClient
      .listAdminUsers()
      .then((users) => {
        if (!active) return;
        setAdminUsers(users);
        setAdminStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          handleApiLogout();
          return;
        }
        setAdminError(error.message || "Nutzerkonten konnten nicht geladen werden.");
        setAdminStatus("error");
      });

    return () => {
      active = false;
    };
  }, [apiClient, apiSession, isAdmin]);

  const showAllPhotos = (view = "overview") => {
    setDashboardMode("user");
    setUtilityPage("");
    setSelectedAlbum(null);
    setAlbumsOpen(false);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setSearch("");
    setActiveView(view);
  };

  const selectAlbum = (albumId) => {
    setDashboardMode("user");
    setUtilityPage("");
    setSelectedAlbum(albumId);
    setSelectedPhoto(null);
    setAlbumFilter("");
    setSearch("");
    setActiveView("photos");
  };

  const recordPhotoDimensions = (photoId, width, height) => {
    setPhotoDimensions((current) => ({ ...current, [photoId]: { width, height } }));
  };

  const handleUploadFiles = (selectedFiles) => {
    const files = Array.from(selectedFiles ?? []);
    if (!files.length) {
      showNotice("Es wurde keine Datei ausgewählt.");
      return;
    }

    const supportedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const supportedFiles = files.filter((file) => supportedTypes.has(file.type));
    const unsupportedCount = files.length - supportedFiles.length;
    if (!supportedFiles.length) {
      showNotice("Der Server unterstützt JPEG-, PNG- und WebP-Bilder.");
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
  };

  const handleUpload = (event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    handleUploadFiles(files);
  };

  const downloadPhoto = async (photo) => {
    try {
      const blob = await apiClient.loadPicture(photo.id);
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
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
        return;
      }
      showNotice(error.message || "Foto konnte nicht heruntergeladen werden.");
    }
  };

  const handleUtilityAction = (label) => {
    if (!pageTitles[label]) return;
    if (label === "Profil bearbeiten") setDashboardMode("user");
    setUtilityPage(label);
  };

  const showAdminDashboard = () => {
    if (!isAdmin) return;
    setDashboardMode("admin");
    setUtilityPage("");
  };
  const showUserDashboard = () => {
    setDashboardMode("user");
    setUtilityPage("");
  };

  const handleDashboardNavigation = (destination) => {
    if (destination === "admin") {
      showAdminDashboard();
    } else if (destination === "overview") {
      showAllPhotos("overview");
    } else if (destination === "photos") {
      showAllPhotos("photos");
    } else if (destination === "albums") {
      setDashboardMode("user");
      setUtilityPage("");
      setAlbumsOpen(true);
    } else if (destination === "shared") {
      showAllPhotos("shared");
    }
  };

  const handleCreateAlbum = async (name) => {
    try {
      await apiClient.createAlbum(name);
      setAlbumsOpen(true);
      setApiReload((current) => current + 1);
      showNotice(`Album „${name}“ wurde angelegt.`);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        showNotice(error.message || "Album konnte nicht angelegt werden.");
      }
      return false;
    }
  };

  const handleDeleteAlbum = async (albumId, moveToAlbumId) => {
    try {
      await apiClient.deleteAlbum(albumId, { moveToAlbumId });
      if (String(selectedAlbum) === String(albumId)) setSelectedAlbum(null);
      setApiReload((current) => current + 1);
      showNotice(
        moveToAlbumId
          ? "Fotos wurden verschoben und das Album gelöscht."
          : "Album gelöscht. Die Fotos bleiben in deiner Bibliothek.",
      );
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        showNotice(error.message || "Album konnte nicht gelöscht werden.");
      }
      return false;
    }
  };

  const handleDeletePhoto = async (photo) => {
    if (!window.confirm(`„${photo.filename}“ endgültig vom Server löschen?`)) return;
    try {
      await apiClient.deletePicture(photo.id);
      setSelectedPhoto(null);
      setApiReload((current) => current + 1);
      showNotice("Foto wurde endgültig gelöscht.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        showNotice(error.message || "Foto konnte nicht gelöscht werden.");
      }
    }
  };

  const handlePlacePhotoInAlbum = async (photo, targetAlbum, operation) => {
    const albumId = targetAlbum === NO_ALBUM_TARGET ? null : Number(targetAlbum);
    try {
      const updatedPicture = mapApiPicture(await apiClient.updatePictureAlbum(photo.id, {
        albumId,
        operation,
      }));
      setPhotos((current) =>
        current.map((item) => (String(item.id) === String(updatedPicture.id) ? updatedPicture : item)),
      );
      setSelectedPhoto(updatedPicture);
      showNotice(
        operation === "move"
          ? albumId === null
            ? "Foto wurde aus allen Alben entfernt."
            : "Foto wurde verschoben."
          : "Foto wurde ins Album kopiert.",
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        showNotice(error.message || "Foto konnte nicht dem Album zugeordnet werden.");
      }
    }
  };

  const handleCreateAdminUser = async (user) => {
    setAdminActionError("");
    try {
      const createdUser = await apiClient.createAdminUser(user);
      setAdminUsers((current) => [...current, createdUser]);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        setAdminActionError(error.message || "Nutzerkonto konnte nicht angelegt werden.");
      }
      return false;
    }
  };

  const handleChangeAdminUserRole = async (userId, role) => {
    setAdminActionError("");
    try {
      const updatedUser = await apiClient.changeAdminUserRole(userId, role);
      setAdminUsers((current) =>
        current.map((user) => (user.id === userId ? updatedUser : user)),
      );
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        setAdminActionError(error.message || "Nutzerrolle konnte nicht geändert werden.");
      }
      return false;
    }
  };

  const handleDeleteAdminUser = async (userId) => {
    setAdminActionError("");
    try {
      await apiClient.deleteAdminUser(userId);
      setAdminUsers((current) => current.filter((user) => user.id !== userId));
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleApiLogout();
      } else {
        setAdminActionError(error.message || "Nutzerkonto konnte nicht gelöscht werden.");
      }
      return false;
    }
  };

  const pageTitle = selectedPhoto
    ? selectedPhoto.title
    : selectedAlbum
      ? getAlbumName(selectedAlbum, albums)
      : search.trim()
        ? "Suchergebnisse"
        : activeView === "shared"
          ? "Geteilte Alben"
          : activeView === "overview"
            ? "Übersicht"
            : "Alle Fotos";
  const displayedPageTitle = utilityPage ? pageTitles[utilityPage] : pageTitle;
  const showOverview =
    activeView === "overview" &&
    !selectedAlbum &&
    !search.trim() &&
    !albumFilter &&
    !selectedPhoto;
  const dashboardPageKey = apiStatus !== "ready"
    ? `server-${apiStatus}`
    : utilityPage
      ? `utility-${utilityPage}`
      : isAdminView
        ? "admin"
        : selectedPhoto
          ? `photo-${selectedPhoto.id}`
          : activeView === "shared" && !search.trim() && !selectedAlbum
            ? "shared"
            : showOverview
              ? "overview"
              : selectedAlbum
                ? `album-${selectedAlbum}`
                : "photos";
  const recentPhotos = photos.slice(0, 4);
  const isApiConfigured = Boolean(API_BASE_URL);
  const profile = apiSession
    ? {
        username: apiSession.username,
        email: apiSession.email,
        role: isAdmin ? "Administrator" : "Nutzer",
      }
    : null;

  if (!apiSession) {
    const publicPath = pathname;
    let publicPage;
    if (publicPath === "/login") {
      if (!isApiConfigured) {
        publicPage = (
          <main className="api-login-shell">
            <section className="api-login-card">
              <p className="detail-kicker">AIRPX PHOTOCLOUD</p>
              <h1>Server konfigurieren</h1>
              <p>
                Die Web-App benötigt eine API-Adresse. Setze{" "}
                <code>VITE_API_BASE_URL=/api</code> in <code>webapp/.env.local</code>{" "}
                und starte den Entwicklungsserver neu.
              </p>
            </section>
          </main>
        );
      } else {
        publicPage = <ApiLoginPage onLogin={handleApiLogin} onRegister={handleApiRegister} />;
      }
    } else if (publicPath === "/register") {
      publicPage = <RegisterPage />;
    } else if (publicPath === "/getstarted") {
      publicPage = <GettingStartedPage />;
    } else {
      publicPage = <HomePage loginPath="/login" registerPath="/register" gettingStartedPath="/getstarted" />;
    }
    return (
      <AppLayout
        mode="public"
        onNavigate={(nextPath) => setPathname(nextPath.replace(/\/$/, "") || "/")}
        onThemeChange={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        pathname={publicPath}
        theme={theme}
        transitionKey={publicPath}
      >
        {publicPage}
      </AppLayout>
    );
  }

  let page;
  if (apiStatus === "loading") {
    page = (
      <section aria-label="Serverdaten werden geladen" className="api-page-state api-page-state--loading" role="status">
        <span className="loading-state-label">Deine Fotobibliothek wird vorbereitet …</span>
        <div aria-hidden="true" className="loading-state-skeletons">
          {[0, 1, 2].map((item) => (
            <motion.div
              animate={reduceMotion ? { opacity: 0.7 } : { opacity: [0.42, 0.82, 0.42] }}
              className="loading-state-skeleton"
              key={item}
              transition={reduceMotion ? undefined : { duration: 1.5, delay: item * 0.12, repeat: Infinity, ease: "easeInOut" }}
            >
              <span />
              <i />
              <i />
            </motion.div>
          ))}
        </div>
      </section>
    );
  } else if (apiStatus === "error") {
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
        page={utilityPage}
        profile={profile}
      />
    );
  } else if (isAdminView) {
    page = (
      <AdminDashboard
        actionError={adminActionError}
        currentUserEmail={apiSession.email}
        onChangeUserRole={handleChangeAdminUserRole}
        onCreateUser={handleCreateAdminUser}
        onDeleteUser={handleDeleteAdminUser}
        users={adminUsers}
        usersError={adminError}
        usersStatus={adminStatus}
      />
    );
  } else if (selectedPhoto) {
    page = (
      <PhotoDetail
        albums={flatAlbums}
        capabilities={{
          canEdit: false,
          canToggleFavorite: false,
          canManageAlbums: true,
          canDelete: true,
        }}
        dimensions={photoDimensions[selectedPhoto.id]}
        loadImage={apiClient.loadPicture}
        onBack={() => setSelectedPhoto(null)}
        onDownload={() => downloadPhoto(selectedPhoto)}
        onDimensions={(width, height) =>
          recordPhotoDimensions(selectedPhoto.id, width, height)
        }
        onDelete={() => handleDeletePhoto(selectedPhoto)}
        onPlaceInAlbum={(albumId, operation) =>
          handlePlacePhotoInAlbum(selectedPhoto, albumId, operation)
        }
        photo={selectedPhoto}
      />
    );
  } else if (activeView === "shared" && !search.trim() && !selectedAlbum) {
    page = <SharedAlbumsPage />;
  } else if (showOverview) {
    page = (
      <OverviewPage
        albumsCount={flatAlbums.length}
        loadImage={apiClient.loadPicture}
        onOpenPhoto={setSelectedPhoto}
        onShowAllPhotos={showAllPhotos}
        onUpload={() => uploadInput.current?.click()}
        onDropFiles={handleUploadFiles}
        photoCount={photos.length}
        storageBytes={photos.reduce((total, photo) => total + (Number(photo.sizeBytes) || 0), 0)}
        username={profile.username}
        recentPhotos={recentPhotos}
      />
    );
  } else {
    page = (
      <PhotoGallery
        albumFilter={albumFilter}
        allAlbums={flatAlbums}
        categoryFilter=""
        loadImage={apiClient.loadPicture}
        onOpenPhoto={setSelectedPhoto}
        onUpload={() => uploadInput.current?.click()}
        pageTitle={pageTitle}
        photoCategories={[]}
        setAlbumFilter={setAlbumFilter}
        totalPhotoCount={photos.length}
        visiblePhotos={visiblePhotos}
        canToggleFavorite={false}
      />
    );
  }

  return (
    <AppLayout
      activeNavigation={utilityPage ? "" : isAdminView ? "admin" : selectedAlbum || albumsOpen ? "albums" : activeView}
      hasAdminAccess={isAdmin}
      mode="dashboard"
      onDashboardNavigate={handleDashboardNavigation}
      onNavigate={(nextPath) => setPathname(nextPath.replace(/\/$/, "") || "/")}
      onThemeChange={() => setTheme((current) => current === "dark" ? "light" : "dark")}
      pathname={pathname}
      theme={theme}
    >
      <DashboardLayout
      albums={albums}
      albumsLoading={apiStatus === "loading"}
      albumsOpen={albumsOpen}
      isAdmin={isAdmin}
      isAdminView={isAdminView}
      notice={notice}
      onLogout={handleApiLogout}
      onCreateAlbum={() => setAlbumDialog({ type: "create" })}
      onDeleteAlbum={(albumId) => setAlbumDialog({ type: "delete", albumId })}
      onSearchChange={setSearch}
      onShowAdminDashboard={showAdminDashboard}
      onShowUserDashboard={showUserDashboard}
      onSelectAlbum={selectAlbum}
      onToggleAlbums={() => setAlbumsOpen((open) => !open)}
      onUpload={() => uploadInput.current?.click()}
      onUploadSelected={handleUpload}
      onUtilityAction={handleUtilityAction}
      heading={utilityPage ? pageTitles[utilityPage] : undefined}
      pageTitle={displayedPageTitle}
      profileLabel={profile.role}
      profileName={profile.username}
      profileSubtitle={profile.email}
      search={search}
      selectedAlbum={selectedAlbum}
      pageKey={dashboardPageKey}
      overlay={(
        <AlbumManagementDialog
          albums={flatAlbums}
          dialog={albumDialog}
          onCancel={() => setAlbumDialog(null)}
          onCreate={handleCreateAlbum}
          onDelete={handleDeleteAlbum}
        />
      )}
      showSearch={!utilityPage && activeView !== "shared"}
      uploadAccept="image/jpeg,image/png,image/webp"
      uploadInput={uploadInput}
    >
      {page}
      </DashboardLayout>
    </AppLayout>
  );
}

export default App;
