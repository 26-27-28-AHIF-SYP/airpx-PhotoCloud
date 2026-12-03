import React from "react";
import { Icon } from "./Icon.jsx";

function AlbumTree({ albums, onSelect, selectedAlbum }) {
  return albums.map((album) => {
    const hasChildren = album.children.length > 0;
    return (
      <div className="album-tree-branch" key={album.id}>
        <button
          aria-current={selectedAlbum === album.id ? "page" : undefined}
          className={`album-tree-item ${selectedAlbum === album.id ? "selected" : ""}`}
          onClick={() => onSelect(album.id)}
          type="button"
        >
          <Icon className="tree-folder" name="albums" size={16} />
          <span>{album.name}</span>
        </button>
        {hasChildren && (
          <div className="album-tree-children">
            <AlbumTree
              albums={album.children}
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
