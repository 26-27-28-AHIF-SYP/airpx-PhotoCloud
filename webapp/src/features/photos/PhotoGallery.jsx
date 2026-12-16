import React from "react";
import { motion } from "motion/react";
import { Icon } from "../../components/Icon.jsx";
import { PhotoCard } from "../../components/PhotoCard.jsx";
import { Input } from "../../components/ui.jsx";
import { FAVORITES_FILTER_VALUE } from "./photoFilters.js";
import { staggerList, staggerItem } from "../../motion/motionConfig.js";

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
  onUpload,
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
        <motion.div className="photo-grid" variants={staggerList} initial="hidden" animate="visible">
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
        </motion.div>
      ) : (
        <motion.div className="gallery-empty-state" variants={staggerItem}>
          <span aria-hidden="true" className="gallery-empty-art"><Icon name="photos" size={27} /></span>
          <strong>{totalPhotoCount === 0 ? "Deine Sammlung wartet auf ihr erstes Foto" : "Keine Fotos für diese Auswahl"}</strong>
          <p>{totalPhotoCount === 0 ? "Lade ein Bild hoch und deine Sammlung nimmt Gestalt an." : "Passe den Albumfilter an, um weitere Fotos zu entdecken."}</p>
          {totalPhotoCount === 0 ? (
            <button className="ui-button" onClick={onUpload} type="button"><Icon name="upload" size={17} /> Foto hinzufügen</button>
          ) : albumFilter ? (
            <button className="ui-button ui-button--secondary" onClick={() => setAlbumFilter("")} type="button">Filter zurücksetzen</button>
          ) : null}
        </motion.div>
      )}
    </section>
  );
}

export { PhotoGallery };
