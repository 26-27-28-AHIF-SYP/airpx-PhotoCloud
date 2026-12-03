import React from "react";
import { Icon } from "../../components/Icon.jsx";
import { PhotoCard } from "../../components/PhotoCard.jsx";
import { FAVORITES_FILTER_VALUE } from "./photoFilters.js";

function PhotoGallery({ pageTitle, uploadInput, onUpload, categoryFilter, setCategoryFilter, albumFilter, setAlbumFilter, photoCategories, allAlbums, visiblePhotos, onToggleFavorite, onOpenPhoto }) {
  return (
          <section aria-label={pageTitle} className="gallery">
          <input
            accept="image/*"
            aria-label="Fotos zum Hochladen auswählen"
            className="visually-hidden"
            multiple
            onChange={onUpload}
            ref={uploadInput}
            type="file"
          />
          <div className="gallery-filters">
            <label>
              <span>Kategorie</span>
              <select onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}>
                <option value="">Alle Kategorien</option>
                <optgroup label="Sammlung">
                  <option value={FAVORITES_FILTER_VALUE}>Favoriten</option>
                </optgroup>
                {photoCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label>
              <span>Album</span>
              <select onChange={(event) => setAlbumFilter(event.target.value)} value={albumFilter}>
                <option value="">Alle Alben</option>
                {allAlbums.map((album) => (
                  <option key={album.id} value={album.id}>{`${"— ".repeat(album.depth)}${album.name}`}</option>
                ))}
              </select>
            </label>
            {(categoryFilter || albumFilter) && (
              <button className="clear-filters" onClick={() => { setCategoryFilter(""); setAlbumFilter(""); }} type="button">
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
                  photo={photo}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Icon name="photos" size={24} />
              <strong>Keine Fotos gefunden</strong>
            </div>
          )}
          </section>
  );
}

export { PhotoGallery };
