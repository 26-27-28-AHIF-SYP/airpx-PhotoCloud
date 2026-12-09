import React from "react";
import { Icon } from "./Icon.jsx";

function SharedAlbumCard({ album, onOpen }) {
  return (
    <button
      className="shared-album-card"
      onClick={onOpen}
      style={{ "--album-cover": `url("${album.image}")` }}
      type="button"
    >
      <span aria-hidden="true" className="shared-album-cover" />
      <span className="shared-album-info">
        <strong>{album.name}</strong>
        <span>Von {album.sharedBy}</span>
        <span className="shared-album-activity">{album.activity}</span>
      </span>
      <Icon className="shared-album-chevron" name="chevron" size={16} />
    </button>
  );
}


export { SharedAlbumCard };
