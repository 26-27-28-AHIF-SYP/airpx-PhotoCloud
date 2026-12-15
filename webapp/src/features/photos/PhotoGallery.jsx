import React from "react";
import { Icon } from "../../components/Icon.jsx";
import { PhotoCard } from "../../components/PhotoCard.jsx";
import { Input } from "../../components/ui.jsx";
import { FAVORITES_FILTER_VALUE } from "./photoFilters.js";

function PhotoGallery({
  pageTitle,
  categoryFilter,
  setCategoryFilter,
  albumFilter,
  setAlbumFilter,
  photoCategories,
  allAlbums,
  visiblePhotos,
  totalPhotoCount,
  onToggleFavorite,
  onOpenPhoto,
  loadImage,
  canToggleFavorite = true,
}) {
  return (
    <section aria-label={pageTitle} className="gallery">
      <div className="gallery-filters">
        {(canToggleFavorite || photoCategories.length > 0) && (
          <label>
            <span>Kategorie</span>
            <Input
              as="select"
              onChange={(event) => setCategoryFilter(event.target.value)}
              value={categoryFilter}
            >
              <option value="">Alle Kategorien</option>
              {canToggleFavorite && (
                <optgroup label="Sammlung">
                  <option value={FAVORITES_FILTER_VALUE}>Favoriten</option>
                </optgroup>
              )}
              {photoCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Input>
          </label>
        )}
        {allAlbums.length > 0 && (
          <label>
            <span>Album</span>
            <Input
              as="select"
              onChange={(event) => setAlbumFilter(event.target.value)}
              value={albumFilter}
            >
              <option value="">Alle Alben</option>
              {allAlbums.map((album) => (
                <option key={album.id} value={album.id}>
                  {"— ".repeat(album.depth)}
                  {album.name}
                </option>
              ))}
            </Input>
          </label>
        )}
        {(categoryFilter || albumFilter) && (
          <button
            className="clear-filters"
            onClick={() => {
            setCategoryFilter?.("");
              setAlbumFilter("");
            }}
            type="button"
          >
            Filter zurücksetzen
          </button>
        )}
      </div>
      {visiblePhotos.length ? (
        <div className="photo-grid">
          {visiblePhotos.map((photo) => (
            <PhotoCard
              key={photo.id}
              onFavorite={onToggleFavorite}
              onOpen={() => onOpenPhoto(photo)}
              loadImage={loadImage}
              canToggleFavorite={canToggleFavorite}
              photo={photo}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="photos" size={24} />
          <strong>
            {totalPhotoCount === 0
              ? "Noch keine Fotos hochgeladen"
              : "Keine Fotos für diese Auswahl"}
          </strong>
        </div>
      )}
    </section>
  );
}

export { PhotoGallery };
