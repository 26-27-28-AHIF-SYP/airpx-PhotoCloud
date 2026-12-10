import HomePage from "./home/HomePage.jsx";
import RegisterPage from "./home/RegisterPage.jsx";
import GettingStartedPage from "./home/GettingStartedPage.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { clearAccessToken, downloadPicture, findMissingHashes, listAlbums, listPictures, loadPicture, login, register, setUnauthorizedHandler, uploadPicture } from "./api/client.js";

const iconPaths = {
  home: "M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6",
  photos:
    "M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM4 16l5-5 4 4 2-2 5 5M15.5 8.5h.01",
  albums:
    "M3 7.5h7l2 2H21v9.25A1.25 1.25 0 0 1 19.75 20H4.25A1.25 1.25 0 0 1 3 18.75zM3 7.5V5.25A1.25 1.25 0 0 1 4.25 4h4.5l2 2H19",
  shared:
    "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 8v6M23 11h-6",
  heart:
    "M20.8 8.6c0 5.3-8.8 10.4-8.8 10.4S3.2 13.9 3.2 8.6A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.8 2.2Z",
  search: "m20 20-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
  upload:
    "M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4",
  plus: "M12 5v14M5 12h14",
  chevron: "m9 18 6-6-6-6",
  settings:
    "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 3v2M12 19v2M3 12h2M19 12h2M5.64 5.64l1.42 1.42M16.94 16.94l1.42 1.42M18.36 5.64l-1.42 1.42M7.06 16.94l-1.42 1.42",
  storage: "M4 5h16v14H4zM4 9h16M8 15h.01M12 15h.01",
  devices: "M7 3h10v18H7zM10 6h4M11 18h2M3 7v10M21 7v10",
  help: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  logout:
    "M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6",
  bell:
    "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  edit: "m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z",
  download: "M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3",
};

function Icon({ name, size = 20, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

function toGalleryPhoto(picture) {
  const capturedAt = picture.capturedAt ? new Date(picture.capturedAt) : null;
  return {
    id: picture.id,
    filename: picture.filename,
    title: (picture.filename || `Foto ${picture.id}`).replace(/\.[^.]+$/, ""),
    date: capturedAt && !Number.isNaN(capturedAt.valueOf())
      ? capturedAt.toLocaleDateString("de-AT")
      : "Datum unbekannt",
    albumId: null,
    image: null,
    original: picture,
    favorite: false,
    shared: false,
  };
}

const utilityActions = [
  { label: "Fotos hinzufügen", icon: "upload", upload: true },
  { label: "Speicher & Abo", icon: "storage" },
  { label: "Geräte & Sync", icon: "devices" },
  { label: "Einstellungen", icon: "settings" },
  { label: "Hilfe & Support", icon: "help" },
];

const adminMetrics = [
  { label: "Beispiel-Jobs", value: "2", change: "Demo: Upload · Sync", icon: "upload" },
  { label: "Beispiel-Nutzer", value: "8", change: "Demo: 6 aktiv · 2 offline", icon: "shared" },
  { label: "Beispiel-Freigaben", value: "3", change: "Keine echten Links", icon: "albums" },
  { label: "Beispielstatus", value: "Demo", change: "Keine Live-Messung", icon: "devices" },
];

const adminUsers = [
  { initials: "AK", name: "Anna Keller", email: "anna.keller@example.at", lastSeen: "Jetzt", status: "Online", color: "coral" },
  { initials: "LM", name: "Lukas Mayer", email: "lukas.mayer@example.at", lastSeen: "vor 4 Min.", status: "Synchronisiert", color: "amber" },
  { initials: "MS", name: "Mia Schneider", email: "mia.schneider@example.at", lastSeen: "vor 26 Min.", status: "Online", color: "sage" },
  { initials: "TB", name: "Tom Berger", email: "tom.berger@example.at", lastSeen: "gestern", status: "Offline", color: "plum" },
];

const adminJobs = [
  { id: "upload-anna", user: "Anna Keller", detail: "Lädt 186 Bilder hoch · Familienurlaub", amount: "1,2 GB", progress: 68, icon: "upload", color: "coral" },
  { id: "sync-lukas", user: "Lukas Mayer", detail: "Synchronisiert 248 Fotos", amount: "324 MB", progress: 42, icon: "devices", color: "amber" },
];

const adminShareLinks = [
  { album: "Familienurlaub", owner: "Anna Keller", access: "Link · Passwort", views: "12 Aufrufe", status: "Aktiv" },
  { album: "Sommer in Tirol", owner: "Mia Schneider", access: "Freunde", views: "8 Aufrufe", status: "Aktiv" },
  { album: "Wochenendtrip", owner: "Lukas Mayer", access: "Link", views: "3 Aufrufe", status: "Aktiv" },
];

const adminResources = [
  { label: "Prozessor", detail: "4 Kerne", value: "34 %", percent: 34, color: "cpu" },
  { label: "Arbeitsspeicher", detail: "10,9 von 16 GB", value: "68 %", percent: 68, color: "memory" },
  { label: "Speicherplatz", detail: "2,4 von 4 TB", value: "60 %", percent: 60, color: "disk" },
  { label: "Netzwerk", detail: "Upload / Download", value: "42 / 128 Mb/s", percent: 47, color: "network" },
];

function getAlbumName(albumId, albums) {
  for (const album of albums) {
    if (album.id === albumId) return album.name;
    const childName = getAlbumName(albumId, album.children);
    if (childName) return childName;
  }
  return "";
}

function AlbumTree({ albums, depth = 0, onSelect, selectedAlbum }) {
  return albums.map((album) => {
    const hasChildren = album.children.length > 0;
    return (
      <div className="album-tree-branch" key={album.id}>
        <button
          aria-current={selectedAlbum === album.id ? "page" : undefined}
          className={`album-tree-item ${selectedAlbum === album.id ? "selected" : ""}`}
          onClick={() => onSelect(album.id)}
          style={{ "--tree-depth": depth }}
          type="button"
        >
          <Icon className="tree-folder" name="albums" size={16} />
          <span>{album.name}</span>
        </button>
        {hasChildren && (
          <div className="album-tree-children">
            <AlbumTree
              albums={album.children}
              depth={depth + 1}
              onSelect={onSelect}
              selectedAlbum={selectedAlbum}
            />
          </div>
        )}
      </div>
    );
  });
}

function PhotoImage({ photo, className, alt = photo.title }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl;
    let observer;
    const load = () => {
      observer?.disconnect();
      loadPicture(photo.original).then((url) => {
        objectUrl = url;
        if (active) setSrc(url);
        else URL.revokeObjectURL(url);
      }).catch(() => { if (active) setFailed(true); });
    };
    if (typeof IntersectionObserver === "undefined") load();
    else {
      observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load(); });
      if (imageRef.current) observer.observe(imageRef.current);
    }
    return () => { active = false; observer?.disconnect(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [photo.id]);
  const imageRef = useRef(null);
  return src ? <img alt={alt} className={className} loading="lazy" src={src} /> : <div aria-label={failed ? `${photo.title} konnte nicht geladen werden` : `${photo.title} wird geladen`} className={`${className} photo-image-placeholder`} ref={imageRef} role="img" />;
}

function PhotoCard({ photo, onFavorite, onDownload, onOpen }) {
  return (
    <article className="photo-card">
      <div className="photo-image-wrap">
        <button className="photo-open" onClick={() => onOpen(photo)} type="button" aria-label={`${photo.title} öffnen`}>
          <PhotoImage className="photo-image" photo={photo} />
        </button>
        <button
          aria-label={
            photo.favorite
              ? `${photo.title} aus Favoriten entfernen`
              : `${photo.title} zu Favoriten hinzufügen`
          }
          className={`photo-favorite ${photo.favorite ? "is-favorite" : ""}`}
          onClick={() => onFavorite(photo.id)}
          type="button"
        >
          <Icon name="heart" size={18} />
        </button>
        <button aria-label={`${photo.title} herunterladen`} className="photo-download" onClick={() => onDownload(photo)} type="button"><Icon name="download" size={17} /></button>
      </div>
      <div className="photo-card-caption"><strong>{photo.title}</strong><span>{photo.date}</span></div>
    </article>
  );
}

function OverviewPhoto({ photo, onOpen, context }) {
  return (
    <button className="overview-photo" onClick={onOpen} type="button">
      <PhotoImage alt="" className="overview-photo-image" photo={photo} />
      <span className="overview-photo-info">
        <strong>{photo.title}</strong>
        {context ? (
          <>
            <span>{context}</span>
            <span>{photo.date}</span>
          </>
        ) : (
          <span>{photo.date}</span>
        )}
      </span>
    </button>
  );
}

function App() {
  const [photos, setPhotos] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [photoTotal, setPhotoTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [registerUsername, setRegisterUsername] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerPasswordConfirmation, setRegisterPasswordConfirmation] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [libraryError, setLibraryError] = useState("");
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState("overview");
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [albumsOpen, setAlbumsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploadItems, setUploadItems] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState("");
  const uploadInput = useRef(null);
  const albumTree = useMemo(() => albums.map((album) => ({ id: String(album.id), name: album.name, children: [] })), [albums]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setIsAuthenticated(false);
      setPhotos([]);
      setAlbums([]);
      setIsAdmin(false);
      setUploadItems([]);
      setSelectedPhoto(null);
      setPhotoTotal(0);
      setLoginError("Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.");
    });
  }, []);

  useEffect(() => {
    if (!selectedPhoto) { setSelectedPhotoUrl(""); return; }
    let active = true;
    let objectUrl;
    loadPicture(selectedPhoto.original).then((url) => {
      objectUrl = url;
      if (active) setSelectedPhotoUrl(url);
      else URL.revokeObjectURL(url);
    }).catch((error) => showNotice(error.message));
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [selectedPhoto?.id]);

  useEffect(() => {
    if (!selectedPhoto) return;
    const close = (event) => { if (event.key === "Escape") setSelectedPhoto(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [selectedPhoto]);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("de");
    return photos.filter((photo) => {
      const matchesSearch =
        !query || photo.title.toLocaleLowerCase("de").includes(query);
      const matchesAlbum = !selectedAlbum;
      const matchesView =
        activeView === "favorites"
          ? photo.favorite
          : activeView === "shared"
            ? photo.shared
            : true;

      return matchesSearch && matchesAlbum && matchesView;
    });
  }, [activeView, photos, search, selectedAlbum]);

  const showNotice = (message) => {
    setNotice(message);
    window.clearTimeout(showNotice.timeout);
    showNotice.timeout = window.setTimeout(() => setNotice(""), 3200);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setLoginError("");
    setAuthMessage("");

    try {
      await login(loginEmail, loginPassword);
      setIsAdmin(false);
      setIsAuthenticated(true);
      setLoginPassword("");
      try {
        await refreshLibrary();
      } catch (error) {
        setLibraryError(error.message || "Fotos konnten nicht geladen werden.");
        showNotice(error.message || "Fotos konnten nicht geladen werden.");
      }
    } catch (error) {
      setLoginError(error.message || "Anmeldung fehlgeschlagen.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setLoginError("");
    setAuthMessage("");

    if (loginPassword !== registerPasswordConfirmation) {
      setLoginError("Die Passwörter stimmen nicht überein.");
      setIsLoading(false);
      return;
    }

    try {
      await register(registerUsername, loginEmail, loginPassword);
      setAuthMode("login");
      setRegisterUsername("");
      setRegisterPasswordConfirmation("");
      setLoginPassword("");
      setAuthMessage("Konto erstellt. Du kannst dich jetzt anmelden.");
    } catch (error) {
      setLoginError(error.message || "Registrierung fehlgeschlagen.");
    } finally {
      setIsLoading(false);
    }
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setLoginError("");
    setAuthMessage("");
    setLoginPassword("");
    setRegisterPasswordConfirmation("");
  };

  const refreshLibrary = async () => {
    setLibraryError("");
    const [result, nextAlbums] = await Promise.all([listPictures(1), listAlbums()]);
    setPhotos(result.pictures.map(toGalleryPhoto));
    setPhotoTotal(result.total);
    setPage(1);
    setAlbums(nextAlbums.map((album) => ({ ...album, id: String(album.id) })));
  };

  const loadMorePhotos = async () => {
    setIsLoading(true);
    try {
      const result = await listPictures(page + 1);
      setPhotos((current) => [...current, ...result.pictures.map(toGalleryPhoto)]);
      setPhotoTotal(result.total);
      setPage(page + 1);
    } catch (error) { setLibraryError(error.message || "Fotos konnten nicht geladen werden."); showNotice(error.message || "Fotos konnten nicht geladen werden."); }
    finally { setIsLoading(false); }
  };

  const handleLogout = () => {
    clearAccessToken();
    setIsAuthenticated(false);
    setIsAdmin(false);
    setPhotos([]);
    setAlbums([]);
    setPhotoTotal(0);
    setUploadItems([]);
    setSelectedPhoto(null);
    setLoginPassword("");
    setRegisterPasswordConfirmation("");
    setLoginError("");
    setAuthMessage("");
    setLibraryError("");
  };

  const showAllPhotos = (view = "overview") => {
    setSelectedAlbum(null);
    setSearch("");
    setActiveView(view);
  };

  const selectAlbum = (albumId) => {
    setSelectedAlbum(albumId);
    setSearch("");
    setActiveView("overview");
    showNotice("Die aktuelle Foto-API liefert keine Zuordnung zu Alben.");
  };

  const toggleFavorite = (photoId) => {
    setPhotos((current) =>
      current.map((photo) =>
        photo.id === photoId ? { ...photo, favorite: !photo.favorite } : photo,
      ),
    );
    showNotice("Favoriten werden nur lokal angezeigt und nicht vom Backend gespeichert.");
  };

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    const items = files.map((file) => ({ name: file.name, progress: 0, error: "Wird geprüft …" }));
    setUploadItems(items);
    event.target.value = "";
    const hashes = await Promise.all(files.map(async (file) => {
      try { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))].map((byte) => byte.toString(16).padStart(2, "0")).join(""); }
      catch { return null; }
    }));
    let missing = new Set(hashes.filter(Boolean));
    try { missing = new Set(await findMissingHashes(hashes.filter(Boolean))); }
    catch (error) { showNotice(error.message || "Duplikate konnten nicht geprüft werden."); }
    const nextItems = [...items];
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const hash = hashes[index];
      if (!file.type.startsWith("image/")) { nextItems[index] = { ...nextItems[index], error: "Kein unterstütztes Bildformat." }; setUploadItems([...nextItems]); continue; }
      if (hash && !missing.has(hash)) { nextItems[index] = { ...nextItems[index], progress: 100, error: "Bereits vorhanden – übersprungen." }; setUploadItems([...nextItems]); continue; }
      nextItems[index] = { ...nextItems[index], error: "Upload läuft …" }; setUploadItems([...nextItems]);
      try {
        await uploadPicture(file, (progress) => { nextItems[index] = { ...nextItems[index], progress }; setUploadItems([...nextItems]); }, hash, selectedAlbum);
        nextItems[index] = { ...nextItems[index], progress: 100, error: "Hochgeladen." };
      } catch (error) { nextItems[index] = { ...nextItems[index], error: error.message }; }
      setUploadItems([...nextItems]);
    }
    await refreshLibrary().catch((error) => { setLibraryError(error.message || "Fotos konnten nicht geladen werden."); showNotice(error.message); });
  };

  const handleDownload = async (photo) => {
    try { await downloadPicture(photo.original); }
    catch (error) { showNotice(error.message || "Download fehlgeschlagen."); }
  };

  const handleUtilityAction = (label) => {
    showNotice(
      label === "Benachrichtigungen"
        ? "Du bist auf dem neuesten Stand."
        : `${label} ist in dieser Dashboard-Vorschau noch nicht verbunden.`,
    );
  };

  const pageTitle = selectedAlbum
    ? getAlbumName(selectedAlbum, albumTree)
    : search.trim()
      ? "Suchergebnisse"
      : activeView === "overview"
        ? "Übersicht"
        : activeView === "favorites"
          ? "Favoriten"
          : activeView === "shared"
            ? selectedAlbum
              ? getAlbumName(selectedAlbum, albumTree)
              : "Geteilte Alben"
            : "Alle Fotos";

  const showOverview = activeView === "overview" && !selectedAlbum && !search.trim();
  const recentPhotos = photos.slice(0, 4);

  if (!isAuthenticated) {
    if (window.location.pathname === "/login") {
      const isRegistering = authMode === "register";

      return (
        <main className="public-home login-page">
          <header><a className="public-logo" href="/">airpx<span>cloud</span></a><a href="/register">Registrieren</a></header>
          <form
            aria-labelledby="login-title"
            className="login-card setup-card"
            onSubmit={isRegistering ? handleRegister : handleLogin}
          >
            <span className="login-brand">airpx<span>cloud</span></span>
            <h1 id="login-title">{isRegistering ? "Konto erstellen" : "Bei PhotoCloud anmelden"}</h1>
            <p>
              {isRegistering
                ? "Erstelle dein PhotoCloud-Konto, um deine Fotos sicher zu verwalten."
                : "Melde dich mit deinem PhotoCloud-Konto an, um deine Fotos zu sehen."}
            </p>
            {isRegistering && (
              <>
                <label htmlFor="register-username">Benutzername</label>
                <input
                  autoComplete="username"
                  id="register-username"
                  onChange={(event) => setRegisterUsername(event.target.value)}
                  required
                  type="text"
                  value={registerUsername}
                />
              </>
            )}
            <label htmlFor="login-email">E-Mail</label>
            <input
              autoComplete="username"
              id="login-email"
              onChange={(event) => setLoginEmail(event.target.value)}
              required
              type="email"
              value={loginEmail}
            />
            <label htmlFor="login-password">Passwort</label>
            <input
              autoComplete={isRegistering ? "new-password" : "current-password"}
              id="login-password"
              minLength={isRegistering ? 8 : undefined}
              onChange={(event) => setLoginPassword(event.target.value)}
              required
              type="password"
              value={loginPassword}
            />
            {isRegistering && (
              <>
                <label htmlFor="register-password-confirmation">Passwort wiederholen</label>
                <input
                  autoComplete="new-password"
                  id="register-password-confirmation"
                  minLength={8}
                  onChange={(event) => setRegisterPasswordConfirmation(event.target.value)}
                  required
                  type="password"
                  value={registerPasswordConfirmation}
                />
              </>
            )}
            {authMessage && <p className="login-message" role="status">{authMessage}</p>}
            {loginError && <p className="login-error" role="alert">{loginError}</p>}
            <button className="login-submit" disabled={isLoading} type="submit">
              {isLoading
                ? (isRegistering ? "Konto wird erstellt …" : "Anmeldung läuft …")
                : (isRegistering ? "Registrieren" : "Anmelden")}
            </button>
            <button
              className="login-switch"
              onClick={() => switchAuthMode(isRegistering ? "login" : "register")}
              type="button"
            >
              {isRegistering ? "Du hast bereits ein Konto? Anmelden" : "Noch kein Konto? Registrieren"}
            </button>
          </form>
        </main>
      );
    }
    if (window.location.pathname === "/register") return <RegisterPage loginPath="/login" />;
    if (window.location.pathname.replace(/\/$/, "") === "/getstarted") return <GettingStartedPage />;
    return <HomePage loginPath="/login" registerPath="/register" gettingStartedPath="/getstarted/" />;
  }

  return (
    <div className="app-shell">
      <aside aria-label="Hauptnavigation" className="left-panel">
        <a
          aria-label="AirPX PhotoCloud Startseite"
          className="brand"
          href="#dashboard"
          onClick={() => showAllPhotos()}
        >
          <span aria-hidden="true" className="brand-bubbles">
            <i />
            <i />
            <i />
          </span>
          <span className="brand-name">
            airpx<span>cloud</span>
          </span>
        </a>

        {isAdmin ? (
          <nav aria-label="Administration" className="primary-nav">
            <div className="nav-item active">
              <Icon name="home" size={19} />
              <span>Admin-Dashboard</span>
            </div>
          </nav>
        ) : <nav aria-label="Bibliothek" className="primary-nav">
          <button
            aria-current={activeView === "overview" && !selectedAlbum ? "page" : undefined}
            className={`nav-item ${activeView === "overview" && !selectedAlbum ? "active" : ""}`}
            onClick={() => showAllPhotos()}
            type="button"
          >
            <Icon name="home" size={19} />
            <span>Übersicht</span>
          </button>
          <button
            aria-current={activeView === "photos" ? "page" : undefined}
            className={`nav-item ${activeView === "photos" ? "active" : ""}`}
            onClick={() => showAllPhotos("photos")}
            type="button"
          >
            <Icon name="photos" size={19} />
            <span>Fotos</span>
          </button>
          <button
            aria-current={activeView === "favorites" ? "page" : undefined}
            className={`nav-item ${activeView === "favorites" ? "active" : ""}`}
            onClick={() => showAllPhotos("favorites")}
            type="button"
          >
            <Icon name="heart" size={19} />
            <span>Favoriten</span>
          </button>
          <button
            aria-expanded={albumsOpen}
            className={`nav-item album-toggle ${albumsOpen || selectedAlbum ? "active" : ""}`}
            onClick={() => setAlbumsOpen((open) => !open)}
            type="button"
          >
            <Icon name="albums" size={19} />
            <span>Alben</span>
            <Icon
              className={`tree-chevron ${albumsOpen ? "expanded" : ""}`}
              name="chevron"
              size={15}
            />
          </button>
          {albumsOpen && (albums.length ? (
            <div aria-label="Alben" className="album-tree">
              <AlbumTree
                albums={albumTree}
                onSelect={selectAlbum}
                selectedAlbum={selectedAlbum}
              />
            </div>
          ) : <p className="album-empty">Keine eigenen Alben.</p>)}
        </nav>}

        {!isAdmin && <div className="sidebar-bottom">
          <button
            aria-current={activeView === "shared" ? "page" : undefined}
            className={`nav-item share-link ${activeView === "shared" ? "active" : ""}`}
            onClick={() => showAllPhotos("shared")}
            type="button"
          >
            <Icon name="shared" size={19} />
            <span>Teilen</span>
            <span className="nav-count">0</span>
          </button>
        </div>}
      </aside>

      <main className="main-panel" id="dashboard">
        <header className="topbar">
          <h1>{isAdmin ? "Admin-Dashboard" : pageTitle}</h1>
          <div className="topbar-actions">
            {!isAdmin && (
              <label className="search-field">
                <Icon name="search" size={18} />
                <input
                  aria-label="Fotos suchen"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Fotos suchen"
                  type="search"
                  value={search}
                />
              </label>
            )}
            <div aria-label="Nutzer- oder Admin-Demoansicht wechseln" className="role-switch" role="group">
              <button
                aria-pressed={!isAdmin}
                className={!isAdmin ? "selected" : ""}
                onClick={() => setIsAdmin(false)}
                type="button"
              >
                Nutzer
              </button>
              <button
                aria-pressed={isAdmin}
                className={isAdmin ? "selected" : ""}
                onClick={() => setIsAdmin(true)}
                type="button"
              >
                Admin
              </button>
            </div>
          </div>
        </header>

        <input
          accept="image/jpeg,image/png,image/webp"
          aria-label="Fotos zum Hochladen auswählen"
          className="visually-hidden"
          multiple
          onChange={handleUpload}
          ref={uploadInput}
          type="file"
        />
        {uploadItems.length > 0 && <div className="upload-feedback" aria-live="polite">
          {uploadItems.map((item, index) => <div key={`${item.name}-${index}`}><strong>{item.name}</strong><span>{item.error}</span><progress max="100" value={item.progress} /></div>)}
        </div>}
        {libraryError && <p className="library-error" role="alert">{libraryError} <button onClick={() => refreshLibrary().catch((error) => setLibraryError(error.message))} type="button">Erneut versuchen</button></p>}

        {isLoading && <p aria-live="polite" className="photo-loading">Fotos werden geladen …</p>}

        {isAdmin ? (
          <section aria-label="Admin-Übersicht" className="admin-content">
            <div className="admin-demo-banner" role="note">
              <strong>Demo / Mockdaten</strong>
              <span>Diese Vorschau ist nicht mit einem Admin-Backend verbunden. Nutzer, Jobs, Freigaben und Kennzahlen sind Beispieldaten.</span>
            </div>
            <div className="admin-welcome">
              <div>
                <p>ADMINISTRATIONS-VORSCHAU</p>
                <h2>Beispiel-Dashboard</h2>
                <span>Illustrative Inhalte, keine Live-Systemdaten.</span>
              </div>
              <span className="admin-demo-pill">Demo-Daten</span>
            </div>

            <div className="admin-metrics">
              {adminMetrics.map((metric) => (
                <article className="admin-metric-card" key={metric.label}>
                  <span className="admin-metric-icon">
                    <Icon name={metric.icon} size={19} />
                  </span>
                  <span className="admin-metric-label">{metric.label}</span>
                  <strong>{metric.value}</strong>
                  <span className="admin-metric-change">{metric.change}</span>
                </article>
              ))}
            </div>

            <div className="admin-overview-grid">
              <section aria-labelledby="admin-jobs-title" className="admin-panel admin-jobs-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2 id="admin-jobs-title">Beispieljobs</h2>
                    <span>Beispielhafte Uploads und Synchronisierungen</span>
                  </div>
                  <span className="admin-panel-count">{adminJobs.length} Beispiele</span>
                </div>
                <div className="admin-jobs-list">
                  {adminJobs.map((job) => (
                    <div className="admin-job-row" key={job.id}>
                      <span className={`admin-job-icon ${job.color}`}>
                        <Icon name={job.icon} size={17} />
                      </span>
                      <span className="admin-job-main">
                        <span className="admin-job-heading">
                          <strong>{job.user}</strong>
                          <span>{job.amount}</span>
                        </span>
                        <span className="admin-job-detail">{job.detail}</span>
                        <span
                          aria-label={`${job.progress} Prozent abgeschlossen`}
                          className="admin-job-progress"
                          role="progressbar"
                          aria-valuemax="100"
                          aria-valuemin="0"
                          aria-valuenow={job.progress}
                        >
                          <i className={job.color} style={{ width: `${job.progress}%` }} />
                        </span>
                        <span className="admin-job-percent">{job.progress}% abgeschlossen</span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section aria-labelledby="admin-shares-title" className="admin-panel admin-shares-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2 id="admin-shares-title">Beispiel-Share-Links</h2>
                    <span>Beispiel-Freigaben, keine echten Links</span>
                  </div>
                  <span className="admin-panel-count">{adminShareLinks.length} Beispiele</span>
                </div>
                <div className="admin-share-list">
                  {adminShareLinks.map((share) => (
                    <div className="admin-share-row" key={share.album}>
                      <span className="admin-share-icon"><Icon name="shared" size={16} /></span>
                      <span className="admin-share-main">
                        <strong>{share.album}</strong>
                        <span>{share.owner} · {share.access}</span>
                      </span>
                      <span className="admin-share-meta">
                        <strong>{share.views}</strong>
                        <span><i />{share.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section aria-labelledby="admin-resources-title" className="admin-panel admin-resources-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2 id="admin-resources-title">Beispiel-Host-Auslastung</h2>
                    <span>Beispielwerte, keine Messwerte</span>
                  </div>
                  <Icon name="devices" size={19} />
                </div>
                <div className="admin-resource-list">
                  {adminResources.map((resource) => (
                    <div className="admin-resource-row" key={resource.label}>
                      <span className="admin-resource-heading">
                        <strong>{resource.label}</strong>
                        <span>{resource.value}</span>
                      </span>
                      <span className="admin-resource-detail">{resource.detail}</span>
                      <span
                        aria-label={`${resource.label}: ${resource.value}`}
                        className="admin-resource-track"
                        role="progressbar"
                        aria-valuemax="100"
                        aria-valuemin="0"
                        aria-valuenow={resource.percent}
                      >
                        <i className={resource.color} style={{ width: `${resource.percent}%` }} />
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section aria-labelledby="admin-users-title" className="admin-panel admin-users-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2 id="admin-users-title">Beispiel-Nutzer</h2>
                  <span>Beispielkonten, keine echten Nutzer</span>
                </div>
                <span className="admin-panel-count">8 Demo-Konten</span>
              </div>
              <div className="admin-user-list">
                {adminUsers.map((user) => (
                  <div className="admin-user-row" key={user.email}>
                    <span className={`admin-user-avatar ${user.color}`}>{user.initials}</span>
                    <span className="admin-user-details">
                      <strong>{user.name}</strong>
                      <span>{user.email}</span>
                    </span>
                    <span className="admin-user-date">{user.lastSeen}</span>
                    <span className={`admin-user-status ${user.status === "Offline" ? "offline" : user.status === "Synchronisiert" ? "syncing" : ""}`}>
                      {user.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </section>
        ) : activeView === "shared" && !selectedAlbum && !search.trim() ? (
          <section aria-labelledby="all-shared-albums-title" className="shared-library">
            <div className="shared-library-heading">
              <h2 id="all-shared-albums-title">Alle geteilten Alben</h2>
              <span>Backend-Unterstützung fehlt</span>
            </div>
            <p className="empty-state">Freigaben werden von der aktuellen API noch nicht unterstützt.</p>
          </section>
        ) : showOverview ? (
          <section aria-label="Übersicht" className="overview-content">
            <section aria-labelledby="recent-photos-title" className="overview-section">
              <div className="overview-section-heading">
                <h2 id="recent-photos-title">Zuletzt hinzugefügte Medien</h2>
                <button
                  className="overview-link"
                  onClick={() => showAllPhotos("photos")}
                  type="button"
                >
                  Alle Fotos <Icon name="chevron" size={15} />
                </button>
              </div>
              <div className="overview-photo-grid">
                {recentPhotos.length ? recentPhotos.map((photo) => (
                  <OverviewPhoto
                    key={photo.id}
                    onOpen={() => showAllPhotos("photos")}
                    photo={photo}
                  />
                )) : <p className="data-empty">Deine Fotos erscheinen hier nach dem ersten Upload.</p>}
              </div>
            </section>

            <section
              aria-labelledby="shared-photos-title"
              className="overview-section shared-photos-section"
            >
              <div className="overview-section-heading">
                <h2 id="shared-photos-title">Neu in geteilten Alben</h2>
                <button
                  className="overview-link"
                  onClick={() => showAllPhotos("shared")}
                  type="button"
                >
                  Alle geteilten Alben <Icon name="chevron" size={15} />
                </button>
              </div>
              <div className="overview-photo-grid"><p className="data-empty">Geteilte Fotos sind mit der aktuellen API noch nicht verfügbar.</p></div>
            </section>
          </section>
        ) : (
          <section aria-label={pageTitle} className="gallery">
          {visiblePhotos.length ? (
            <div className="photo-grid">
              {visiblePhotos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  onFavorite={toggleFavorite}
                  onDownload={handleDownload}
                  onOpen={setSelectedPhoto}
                  photo={photo}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Icon name="photos" size={24} />
              <strong>{isLoading ? "Fotos werden geladen …" : selectedAlbum ? "Album-Zuordnung nicht verfügbar" : "Keine Fotos gefunden"}</strong>
              {selectedAlbum && <span>Die aktuelle API liefert keine Fotozuordnung zu Alben.</span>}
            </div>
          )}
          {!selectedAlbum && photos.length < photoTotal && <button className="load-more-button" disabled={isLoading} onClick={loadMorePhotos} type="button">{isLoading ? "Lädt …" : "Mehr Fotos laden"}</button>}
          </section>
        )}
      </main>

      <aside aria-label="Profil und seltene Aktionen" className={`right-panel ${isAdmin ? "admin-right-panel" : ""}`}>
        <section className={`profile-card ${isAdmin ? "admin-profile-card" : ""}`}>
          <div className="profile-cover">
            <span className="profile-avatar">{isAdmin ? "A" : "S"}</span>
            <button
              aria-label="Profil bearbeiten"
              className="profile-edit"
              onClick={() => handleUtilityAction("Profil bearbeiten")}
              type="button"
            >
              <Icon name="edit" size={15} />
            </button>
          </div>
          <div className="profile-info">
            <h2>{loginEmail.split("@")[0]}</h2>
            <span>{isAdmin ? "Admin-Demo" : loginEmail}</span>
          </div>
        </section>

        {!isAdmin && <section aria-label="Benachrichtigungen" className="notification-card">
          <div className="notification-card-icon">
            <Icon name="bell" size={18} />
          </div>
          <div className="notification-card-copy">
            <strong>Benachrichtigungen</strong>
            <span>Freigaben und Benachrichtigungen sind noch nicht angebunden.</span>
          </div>
        </section>}

        {isAdmin ? (
          <section aria-label="Systemstatus" className="admin-status-card">
            <span><strong>Demo / Mockdaten</strong><small>Kein echter Systemstatus</small></span>
          </section>
        ) : <section className="utility-section">
          <h2>Weitere Optionen</h2>
          <nav aria-label="Weitere Optionen" className="utility-nav">
            {utilityActions.map((action) => (
              <button
                className="utility-item"
                key={action.label}
                onClick={() =>
                  action.upload
                    ? uploadInput.current?.click()
                    : handleUtilityAction(action.label)
                }
                type="button"
              >
                <Icon name={action.icon} size={18} />
                <span>{action.label}</span>
                <Icon className="utility-chevron" name="chevron" size={15} />
              </button>
            ))}
          </nav>
        </section>}

        <button
          className="logout-button"
          onClick={handleLogout}
          type="button"
        >
          <Icon name="logout" size={17} />
          Abmelden
        </button>
      </aside>

      {notice && (
        <div aria-live="polite" className="toast" role="status">
          {notice}
        </div>
      )}
      {selectedPhoto && <div aria-label={selectedPhoto.title} aria-modal="true" className="photo-lightbox" onClick={() => setSelectedPhoto(null)} role="dialog">
        <button aria-label="Foto schließen" className="photo-lightbox-close" onClick={() => setSelectedPhoto(null)} type="button">×</button>
        {selectedPhotoUrl ? <img alt={selectedPhoto.filename} onClick={(event) => event.stopPropagation()} src={selectedPhotoUrl} /> : <span>Foto wird geladen …</span>}
        <div className="photo-lightbox-footer" onClick={(event) => event.stopPropagation()}><strong>{selectedPhoto.filename}</strong><button onClick={() => handleDownload(selectedPhoto)} type="button"><Icon name="download" size={17} /> Original herunterladen</button></div>
      </div>}
    </div>
  );
}

export default App;
