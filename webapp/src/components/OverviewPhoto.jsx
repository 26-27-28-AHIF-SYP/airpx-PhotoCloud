import React from "react";

function OverviewPhoto({ photo, onOpen, context }) {
  return (
    <article className="overview-photo">
      <button aria-label={`Foto ${photo.title} öffnen`} className="overview-photo-open" onClick={onOpen} type="button">
        <img alt={photo.title} loading="lazy" src={photo.image} />
      </button>
      <div className="overview-photo-info">
        <strong>{photo.title}</strong>
        <span>{context ?? photo.filename} · {photo.date}</span>
        <span className="photo-tag-list">
          {photo.tags.slice(0, 3).map((tag) => <i key={tag}>{tag}</i>)}
        </span>
      </div>
    </article>
  );
}


export { OverviewPhoto };
