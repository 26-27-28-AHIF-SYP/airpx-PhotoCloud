import React, { useEffect, useState } from "react";

function AlbumManagementDialog({ dialog, albums, onCancel, onCreate, onDelete }) {
  const [name, setName] = useState("");
  const [moveToAlbumId, setMoveToAlbumId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName("");
    setMoveToAlbumId("");
    setIsSaving(false);
  }, [dialog]);

  if (!dialog) return null;

  const album = dialog.type === "delete"
    ? albums.find((item) => item.id === String(dialog.albumId))
    : null;

  const submit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const succeeded = dialog.type === "create"
        ? await onCreate(name.trim())
        : await onDelete(album.id, moveToAlbumId || null);
      if (succeeded) onCancel();
    } finally {
      setIsSaving(false);
    }
  };

  if (dialog.type === "delete" && !album) return null;

  const deletingPhotos = !moveToAlbumId;
  return (
    <div className="dialog-backdrop">
      <section
        aria-labelledby="album-dialog-title"
        aria-modal="true"
        className="crud-dialog"
        role="dialog"
      >
        <form className="utility-form" onSubmit={submit}>
          <h2 id="album-dialog-title">
            {dialog.type === "create" ? "Album anlegen" : `Album „${album.name}“ löschen`}
          </h2>
          {dialog.type === "create" ? (
            <label>
              Albumname
              <input
                autoFocus
                maxLength={100}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
          ) : (
            <>
              <label>
                Was soll mit den Fotos geschehen?
                <select
                  onChange={(event) => setMoveToAlbumId(event.target.value)}
                  value={moveToAlbumId}
                >
                  <option value="">Nicht verschieben – endgültig löschen</option>
                  {albums
                    .filter((item) => item.id !== album.id)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {`${"— ".repeat(item.depth)}${item.name}`}
                      </option>
                    ))}
                </select>
              </label>
              <p className="utility-muted">
                {deletingPhotos
                  ? "Ohne Zielalbum werden alle Fotos aus diesem Album dauerhaft aus deiner Bibliothek und aus allen anderen Alben gelöscht."
                  : "Die Fotos werden in das gewählte Album verschoben. Die Bilddateien bleiben erhalten."}
              </p>
            </>
          )}
          <div className="crud-dialog-actions">
            <button
              className="detail-action-button secondary"
              disabled={isSaving}
              onClick={onCancel}
              type="button"
            >
              Abbrechen
            </button>
            <button
              className={`detail-action-button ${dialog.type === "delete" && deletingPhotos ? "danger" : ""}`}
              disabled={isSaving || (dialog.type === "create" && !name.trim())}
              type="submit"
            >
              {dialog.type === "create"
                ? "Album anlegen"
                : deletingPhotos
                  ? "Album und Fotos endgültig löschen"
                  : "Fotos verschieben und Album löschen"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export { AlbumManagementDialog };
