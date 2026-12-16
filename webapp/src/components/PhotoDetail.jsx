import React, { useEffect, useState } from "react";
import { Icon } from "./Icon.jsx";
import { PhotoImage } from "./PhotoImage.jsx";
import { Input } from "./ui.jsx";
import {
  formatBytes,
  getAlbumName,
  NO_ALBUM_TARGET,
} from "../utils/albumUtils.js";

function PhotoDetail({
  photo,
  albums,
  dimensions,
  onBack,
  onDimensions,
  onToggleFavorite,
  onUpdateTitle,
  onPlaceInAlbum,
  onDownload,
  onDelete,
  loadImage,
  capabilities,
}) {
  const [imageError, setImageError] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(photo.title);
  const [titleError, setTitleError] = useState("");
  const [targetAlbumId, setTargetAlbumId] = useState("");
  const canEdit = capabilities?.canEdit ?? true;
  const canToggleFavorite = capabilities?.canToggleFavorite ?? true;
  const canManageAlbums = capabilities?.canManageAlbums ?? true;
  const canDelete = capabilities?.canDelete ?? true;
  const albumTree = albums;

  useEffect(() => {
    setDraftTitle(photo.title);
    setIsEditingTitle(false);
    setTitleError("");
  }, [photo.id, photo.title]);

  useEffect(() => {
    setTargetAlbumId("");
  }, [photo.id]);

  const saveTitle = (event) => {
    event.preventDefault();
    const title = draftTitle.trim();
    if (!title) {
      setTitleError("Der Titel darf nicht leer sein.");
      return;
    }

    onUpdateTitle(title);
    setIsEditingTitle(false);
    setTitleError("");
  };

  const placeInAlbum = (operation) => {
    if (targetAlbumId) onPlaceInAlbum(targetAlbumId, operation);
  };

  return (
    <section aria-label={`Details für ${photo.filename}`} className="photo-detail">
      <button className="detail-back" onClick={onBack} type="button">
        <Icon name="chevron" size={16} /> Zurück zur Galerie
      </button>
      <div className="photo-detail-layout">
        <div className="photo-detail-preview">
          <PhotoImage
            alt={photo.filename}
            loadImage={loadImage}
            onLoad={(event) => onDimensions(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)}
            onError={() => setImageError(true)}
            onLoadError={() => setImageError(true)}
            photo={photo}
            sharedLayoutId={`photo-image-${photo.id}`}
          />
        </div>
        <div className="photo-detail-info">
          <p className="detail-kicker">FOTODETAILS</p>
          {isEditingTitle ? (
            <form className="photo-title-form" onSubmit={saveTitle}>
              <label htmlFor="photo-title">Fototitel</label>
              <div>
                <Input
                  autoFocus
                  id="photo-title"
                  onChange={(event) => setDraftTitle(event.target.value)}
                  value={draftTitle}
                />
                <button className="detail-action-button" type="submit">
                  Speichern
                </button>
                <button
                  className="detail-action-button secondary"
                  onClick={() => {
                    setDraftTitle(photo.title);
                    setIsEditingTitle(false);
                    setTitleError("");
                  }}
                  type="button"
                >
                  Abbrechen
                </button>
              </div>
              {titleError && (
                <span className="form-error" role="alert">
                  {titleError}
                </span>
              )}
            </form>
          ) : (
            <h2>{photo.title}</h2>
          )}
          <span className="detail-filename">{photo.filename}</span>
          <div className="detail-tags">
            {photo.tags.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
          <div className="photo-detail-actions">
            {canToggleFavorite && (
              <button
                aria-pressed={photo.favorite}
                className="detail-action-button"
                onClick={onToggleFavorite}
                type="button"
              >
                {photo.favorite
                  ? "Aus Favoriten entfernen"
                  : "Zu Favoriten hinzufügen"}
              </button>
            )}
            {canEdit && (
              <button
                className="detail-action-button secondary"
                onClick={() => setIsEditingTitle(true)}
                type="button"
              >
                Titel bearbeiten
              </button>
            )}
            {canManageAlbums && (
              <details className="photo-album-disclosure">
                <summary>Album wechseln</summary>
                <div className="photo-album-actions">
                  <label className="detail-album-select">
                    <span>Zielalbum</span>
                    <Input
                      as="select"
                      aria-label="Zielalbum"
                      onChange={(event) => setTargetAlbumId(event.target.value)}
                      value={targetAlbumId}
                    >
                      <option value="">Album auswählen</option>
                      <option value={NO_ALBUM_TARGET}>Fotos (ohne Album)</option>
                      {albums.map((album) => (
                        <option key={album.id} value={album.id}>
                          {`${"— ".repeat(album.depth)}${album.name}`}
                        </option>
                      ))}
                    </Input>
                  </label>
                  <button
                    className="detail-action-button secondary"
                    disabled={!targetAlbumId}
                    onClick={() => placeInAlbum("move")}
                    type="button"
                  >
                    {targetAlbumId === NO_ALBUM_TARGET
                      ? "Aus Album entfernen"
                      : "In Album verschieben"}
                  </button>
                  <button
                    className="detail-action-button secondary"
                    disabled={!targetAlbumId || targetAlbumId === NO_ALBUM_TARGET}
                    onClick={() => placeInAlbum("copy")}
                    type="button"
                  >
                    In Album kopieren
                  </button>
                </div>
              </details>
            )}
            <button
              className="detail-action-button secondary"
              onClick={onDownload}
              type="button"
            >
              Foto herunterladen
            </button>
            {canDelete && (
              <button
                className="detail-action-button danger"
                onClick={onDelete}
                type="button"
              >
                Foto löschen
              </button>
            )}
          </div>
          <dl className="detail-metadata">
            <div><dt>Auflösung</dt><dd>{dimensions ? `${dimensions.width} × ${dimensions.height} px` : imageError ? "Nicht verfügbar" : "Wird geladen …"}</dd></div>
            <div><dt>Dateigröße</dt><dd>{formatBytes(photo.sizeBytes)}</dd></div>
            <div><dt>Dateityp</dt><dd>{photo.mimeType}</dd></div>
            <div><dt>Aufgenommen</dt><dd>{photo.capturedAt ? new Date(photo.capturedAt).toLocaleString("de-AT", { dateStyle: "medium", timeStyle: "short" }) : "Nicht verfügbar"}</dd></div>
            <div>
              <dt>Alben</dt>
              <dd>
                {photo.albumIds === null
                  ? "Nicht verfügbar"
                  : photo.albumIds.length
                    ? photo.albumIds
                        .map((albumId) => getAlbumName(albumId, albumTree))
                        .filter(Boolean)
                        .join(", ")
                    : "Fotos"}
              </dd>
            </div>
            <div><dt>Foto-ID</dt><dd>#{photo.id}</dd></div>
            <div className="detail-hash"><dt>SHA-256</dt><dd>{photo.sha256 || "Nicht verfügbar"}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}


export { PhotoDetail };
