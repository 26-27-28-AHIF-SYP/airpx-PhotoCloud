import React from "react";
import { Icon } from "./Icon.jsx";

function AlbumTree({ albums, onSelect, onDelete, selectedAlbum }) {
  return albums.map((album) => {
    const hasChildren = album.children.length > 0;
    return (
      <div className="album-tree-branch" key={album.id}>
        <div className="album-tree-row">
          <button
            aria-current={selectedAlbum === album.id ? "page" : undefined}
            className={`album-tree-item ${selectedAlbum === album.id ? "selected" : ""}`}
            onClick={() => onSelect(album.id)}
            type="button"
          >
            <Icon className="tree-folder" name="albums" size={16} />
            <span>{album.name}</span>
          </button>
          <button
            aria-label={`Album ${album.name} löschen`}
            className="album-delete-button"
            onClick={() => onDelete(album.id)}
            type="button"
          >
            <Icon name="trash" size={14} />
          </button>
        </div>
        {hasChildren && (
          <div className="album-tree-children">
            <AlbumTree
              albums={album.children}
              onDelete={onDelete}
              onSelect={onSelect}
              selectedAlbum={selectedAlbum}
            />
          </div>
        )}
      </div>
    );
  });
}


export { AlbumTree };
