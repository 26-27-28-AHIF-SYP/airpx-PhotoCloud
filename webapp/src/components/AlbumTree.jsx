import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon.jsx";
import { motionSprings, staggerItem, staggerList } from "../motion/motionConfig.js";

function AlbumTree({ albums, onSelect, onDelete, selectedAlbum }) {
  const reduceMotion = useReducedMotion();
  return albums.map((album) => {
    const hasChildren = album.children.length > 0;
    return (
      <motion.div className="album-tree-branch" key={album.id} variants={staggerItem}>
        <div className="album-tree-row">
          <motion.button
            aria-current={selectedAlbum === album.id ? "page" : undefined}
            className={`album-tree-item ${selectedAlbum === album.id ? "selected" : ""}`}
            onClick={() => onSelect(album.id)}
            type="button"
            whileHover={reduceMotion ? undefined : { x: 2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            transition={motionSprings.tactile}
          >
            <Icon className="tree-folder" name="albums" size={16} />
            <span>{album.name}</span>
          </motion.button>
          <motion.button
            aria-label={`Album ${album.name} löschen`}
            className="album-delete-button"
            onClick={() => onDelete(album.id)}
            type="button"
            whileHover={reduceMotion ? undefined : { rotate: -7, scale: 1.08 }}
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            transition={motionSprings.tactile}
          >
            <Icon name="trash" size={14} />
          </motion.button>
        </div>
        {hasChildren && (
          <motion.div className="album-tree-children" variants={staggerList}>
            <AlbumTree
              albums={album.children}
              onDelete={onDelete}
              onSelect={onSelect}
              selectedAlbum={selectedAlbum}
            />
          </motion.div>
        )}
      </motion.div>
    );
  });
}


export { AlbumTree };
