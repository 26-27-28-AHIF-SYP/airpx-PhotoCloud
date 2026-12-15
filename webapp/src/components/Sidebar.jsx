import React from "react";
import { AlbumTree } from "./AlbumTree.jsx";
import { Icon } from "./Icon.jsx";

function Sidebar({
  selectedAlbum,
  albums,
  albumsOpen,
  albumsLoading,
  onToggleAlbums,
  onCreateAlbum,
  onDeleteAlbum,
  onSelectAlbum,
}) {
  return (
    <aside aria-label="Albumnavigation" className="left-panel">
      <div className="sidebar-heading">
        <h2>Deine Alben</h2>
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
      <nav aria-label="Alben" className="primary-nav album-navigation">
        <button
          aria-current={selectedAlbum ? "page" : undefined}
          aria-expanded={albumsOpen}
          className={`nav-item album-toggle ${albumsOpen || selectedAlbum ? "active" : ""}`}
          onClick={onToggleAlbums}
          type="button"
        >
          <Icon name="albums" size={19} />
          <span>{selectedAlbum ? "Ausgewähltes Album" : "Alle Alben"}</span>
          <Icon
            className={`tree-chevron ${albumsOpen ? "expanded" : ""}`}
            name="chevron"
            size={15}
          />
        </button>
        {albumsOpen && (
          <div aria-label="Alben" className="album-tree">
            {albumsLoading ? (
              <span className="sidebar-empty" role="status">Alben werden geladen …</span>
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
    </aside>
  );
}

export { Sidebar };
