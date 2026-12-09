import React from "react";
import { AlbumTree } from "./AlbumTree.jsx";
import { Icon } from "./Icon.jsx";

function Sidebar({
  activeView,
  selectedAlbum,
  albums,
  albumsOpen,
  albumsLoading,
  onToggleAlbums,
  onShowAllPhotos,
  onCreateAlbum,
  onDeleteAlbum,
  onSelectAlbum,
}) {
  return (
    <aside aria-label="Hauptnavigation" className="left-panel">
      <a
        aria-label="AirPX PhotoCloud Startseite"
        className="brand"
        href="#dashboard"
        onClick={() => onShowAllPhotos()}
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

      <nav aria-label="Bibliothek" className="primary-nav">
        <button
          aria-current={activeView === "overview" && !selectedAlbum ? "page" : undefined}
          className={`nav-item ${activeView === "overview" && !selectedAlbum ? "active" : ""}`}
          onClick={() => onShowAllPhotos()}
          type="button"
        >
          <Icon name="home" size={19} />
          <span>Übersicht</span>
        </button>
        <button
          aria-current={activeView === "photos" ? "page" : undefined}
          className={`nav-item ${activeView === "photos" ? "active" : ""}`}
          onClick={() => onShowAllPhotos("photos")}
          type="button"
        >
          <Icon name="photos" size={19} />
          <span>Fotos</span>
        </button>
        <div className="album-nav-row">
          <button
            aria-expanded={albumsOpen}
            className={`nav-item album-toggle ${albumsOpen || selectedAlbum ? "active" : ""}`}
            onClick={onToggleAlbums}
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
          <button
            aria-label="Album anlegen"
            className="album-create-button"
            disabled={albumsLoading}
            onClick={onCreateAlbum}
            type="button"
          >
            <Icon name="plus" size={17} />
          </button>
        </div>
        {albumsOpen && (
          <div aria-label="Alben" className="album-tree">
            {albumsLoading ? (
              <span className="sidebar-empty">Alben werden geladen …</span>
            ) : albums.length ? (
              <AlbumTree
                albums={albums}
                onDelete={onDeleteAlbum}
                onSelect={onSelectAlbum}
                selectedAlbum={selectedAlbum}
              />
            ) : (
              <span className="sidebar-empty">Noch keine Alben angelegt.</span>
            )}
          </div>
        )}
      </nav>

      <div className="sidebar-bottom">
        <button
          aria-current={activeView === "shared" ? "page" : undefined}
          className={`nav-item share-link ${activeView === "shared" ? "active" : ""}`}
          onClick={() => onShowAllPhotos("shared")}
          type="button"
        >
          <Icon name="shared" size={19} />
          <span>Teilen</span>
        </button>
      </div>
    </aside>
  );
}

export { Sidebar };
