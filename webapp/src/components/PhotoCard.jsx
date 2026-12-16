import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon.jsx";
import { PhotoImage } from "./PhotoImage.jsx";
import { motionSprings, staggerItem } from "../motion/motionConfig.js";

function PhotoCard({ photo, onFavorite, onOpen, loadImage, canToggleFavorite = true }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.article
      className="photo-card"
      variants={staggerItem}
      whileHover={reduceMotion ? undefined : { y: -4, scale: 1.015 }}
      whileTap={reduceMotion ? undefined : { scale: 0.99 }}
      transition={motionSprings.tactile}
    >
      <div className="photo-image-wrap">
        <button aria-label={`Foto ${photo.title} öffnen`} className="photo-image-open" onClick={onOpen} type="button">
          <PhotoImage
            alt={photo.title}
            className="photo-image"
            loadImage={loadImage}
            loading="lazy"
            photo={photo}
            sharedLayoutId={`photo-image-${photo.id}`}
          />
        </button>
        {canToggleFavorite && (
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
        )}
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
    </motion.article>
  );
}


export { PhotoCard };
