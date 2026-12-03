import React from "react";
import { Icon } from "./Icon.jsx";

function PhotoCard({ photo, onFavorite, onOpen }) {
  return (
    <article className="photo-card">
      <div className="photo-image-wrap">
        <button aria-label={`Foto ${photo.title} öffnen`} className="photo-image-open" onClick={onOpen} type="button">
          <img alt={photo.title} className="photo-image" loading="lazy" src={photo.image} />
        </button>
        <button
          aria-label={
            photo.favorite
              ? `${photo.title} aus Favoriten entfernen`
              : `${photo.title} zu Favoriten hinzufügen`
          }
          className={`photo-favorite ${photo.favorite ? "is-favorite" : ""}`}
          onClick={() => onFavorite(photo.id)}
          type="button"
        >
          <Icon name="heart" size={18} />
        </button>
      </div>
      <button className="photo-card-info" onClick={onOpen} type="button">
        <span className="photo-card-heading">
          <strong>{photo.title}</strong>
          <span>{photo.date}</span>
        </span>
        <span className="photo-card-filename">{photo.filename}</span>
        <span className="photo-tag-list">
          {photo.tags.slice(0, 3).map((tag) => <i key={tag}>{tag}</i>)}
        </span>
      </button>
    </article>
  );
}


export { PhotoCard };
