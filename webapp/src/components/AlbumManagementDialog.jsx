import React, { useEffect, useState } from "react";
import { Button, Input } from "./ui.jsx";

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

  const movingPhotos = Boolean(moveToAlbumId);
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
              <Input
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
                <Input
                  as="select"
                  onChange={(event) => setMoveToAlbumId(event.target.value)}
                  value={moveToAlbumId}
                >
                  <option value="">Nicht verschieben</option>
                  {albums
                    .filter((item) => item.id !== album.id)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {`${"— ".repeat(item.depth)}${item.name}`}
                      </option>
                    ))}
                </Input>
              </label>
              <p className="utility-muted">
                {movingPhotos
                  ? "Die Fotos werden in das gewählte Album verschoben. Die Bilddateien bleiben in deiner Bibliothek erhalten."
                  : "Das Album und seine Zuordnungen werden entfernt. Die Fotos bleiben in deiner Bibliothek erhalten."}
              </p>
            </>
          )}
          <div className="crud-dialog-actions">
            <Button
              className="detail-action-button secondary"
              disabled={isSaving}
              onClick={onCancel}
              type="button"
            >
              Abbrechen
            </Button>
            <Button
              className={`detail-action-button ${dialog.type === "delete" ? "danger" : ""}`}
              disabled={isSaving || (dialog.type === "create" && !name.trim())}
              type="submit"
            >
              {dialog.type === "create"
                ? "Album anlegen"
                : movingPhotos
                  ? "Fotos verschieben und Album löschen"
                  : "Album löschen"}
              </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

export { AlbumManagementDialog };
