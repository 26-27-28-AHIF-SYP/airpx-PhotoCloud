import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon.jsx";
import { motionSprings, staggerItem } from "../motion/motionConfig.js";

function SharedAlbumCard({ album, onOpen }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.button
      className="shared-album-card"
      onClick={onOpen}
      style={{ "--album-cover": `url("${album.image}")` }}
      type="button"
      variants={staggerItem}
      whileHover={reduceMotion ? undefined : { y: -3, scale: 1.015 }}
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      transition={motionSprings.tactile}
    >
      <span aria-hidden="true" className="shared-album-cover" />
      <span className="shared-album-info">
        <strong>{album.name}</strong>
        <span>Von {album.sharedBy}</span>
        <span className="shared-album-activity">{album.activity}</span>
      </span>
      <Icon className="shared-album-chevron" name="chevron" size={16} />
    </motion.button>
  );
}


export { SharedAlbumCard };
