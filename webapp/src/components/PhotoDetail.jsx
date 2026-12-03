import React, { useState } from "react";
import { albumTree } from "../data/mockData.js";
import { Icon } from "./Icon.jsx";
import { formatBytes, getAlbumName } from "../utils/albumUtils.js";

function PhotoDetail({ photo, dimensions, onBack, onDimensions }) {
  const [imageError, setImageError] = useState(false);
  return (
    <section aria-label={`Details für ${photo.filename}`} className="photo-detail">
      <button className="detail-back" onClick={onBack} type="button">
        <Icon name="chevron" size={16} /> Zurück zur Galerie
      </button>
      <div className="photo-detail-layout">
        <div className="photo-detail-preview">
          <img
            alt={photo.filename}
            onLoad={(event) => onDimensions(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)}
            onError={() => setImageError(true)}
            src={photo.image}
          />
        </div>
        <div className="photo-detail-info">
          <p className="detail-kicker">FOTODETAILS</p>
          <h2>{photo.title}</h2>
          <span className="detail-filename">{photo.filename}</span>
          <div className="detail-tags">
            {photo.tags.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
          <dl className="detail-metadata">
            <div><dt>Auflösung</dt><dd>{dimensions ? `${dimensions.width} × ${dimensions.height} px` : imageError ? "Nicht verfügbar" : "Wird geladen …"}</dd></div>
            <div><dt>Dateigröße</dt><dd>{formatBytes(photo.sizeBytes)}</dd></div>
            <div><dt>Dateityp</dt><dd>{photo.mimeType}</dd></div>
            <div><dt>Aufgenommen</dt><dd>{photo.capturedAt ? new Date(photo.capturedAt).toLocaleString("de-AT", { dateStyle: "medium", timeStyle: "short" }) : "Nicht verfügbar"}</dd></div>
            <div><dt>Album</dt><dd>{getAlbumName(photo.albumId, albumTree) || "Ohne Album"}</dd></div>
            <div><dt>Foto-ID</dt><dd>#{photo.id}</dd></div>
            <div className="detail-hash"><dt>SHA-256</dt><dd>{photo.sha256 || "Nicht verfügbar"}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}


export { PhotoDetail };
