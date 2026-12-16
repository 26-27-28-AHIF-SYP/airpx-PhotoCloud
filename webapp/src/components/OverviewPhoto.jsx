import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { PhotoImage } from "./PhotoImage.jsx";
import { motionSprings, staggerItem } from "../motion/motionConfig.js";

function OverviewPhoto({ photo, onOpen, context, loadImage, showTags = true }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.article
      className="overview-photo"
      variants={staggerItem}
      whileHover={reduceMotion ? undefined : { y: -4, scale: 1.015 }}
      whileTap={reduceMotion ? undefined : { scale: 0.99 }}
      transition={motionSprings.tactile}
    >
      <button aria-label={`Foto ${photo.title} öffnen`} className="overview-photo-open" onClick={onOpen} type="button">
        <PhotoImage alt={photo.title} loadImage={loadImage} loading="lazy" photo={photo} sharedLayoutId={`photo-image-${photo.id}`} />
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
    </motion.article>
  );
}


export { OverviewPhoto };
