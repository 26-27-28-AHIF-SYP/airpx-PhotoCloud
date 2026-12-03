import React from "react";
import { PhotoImage } from "./PhotoImage.jsx";

function OverviewPhoto({ photo, onOpen, context, loadImage, showTags = true }) {
  return (
    <article className="overview-photo">
      <button aria-label={`Foto ${photo.title} öffnen`} className="overview-photo-open" onClick={onOpen} type="button">
        <PhotoImage alt={photo.title} loadImage={loadImage} loading="lazy" photo={photo} />
      </button>
      <div className="overview-photo-info">
        <strong>{photo.title}</strong>
        <span>{context ?? photo.filename} · {photo.date}</span>
        {showTags && (
          <span className="photo-tag-list">
            {photo.tags.slice(0, 3).map((tag) => <i key={tag}>{tag}</i>)}
          </span>
        )}
      </div>
    </article>
  );
}


export { OverviewPhoto };
