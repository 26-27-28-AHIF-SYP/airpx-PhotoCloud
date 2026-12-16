import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { AlbumTree } from "./AlbumTree.jsx";
import { Icon } from "./Icon.jsx";
import { motionSprings, staggerList } from "../motion/motionConfig.js";

function Sidebar({
  selectedAlbum,
  albums,
  albumsOpen,
  albumsLoading,
  onToggleAlbums,
  onCreateAlbum,
  onDeleteAlbum,
  onSelectAlbum,
}) {
  const reduceMotion = useReducedMotion();
  return (
    <aside aria-label="Albumnavigation" className="left-panel">
      <div className="sidebar-heading">
        <h2>Deine Alben</h2>
        <motion.button
          aria-label="Album anlegen"
          className="album-create-button"
          disabled={albumsLoading}
          onClick={onCreateAlbum}
          type="button"
          whileHover={reduceMotion ? undefined : { rotate: 8, scale: 1.06 }}
          whileTap={reduceMotion ? undefined : { scale: 0.9 }}
          transition={motionSprings.tactile}
        >
          <Icon name="plus" size={17} />
        </motion.button>
      </div>
      <nav aria-label="Alben" className="primary-nav album-navigation">
        <motion.button
          aria-current={selectedAlbum ? "page" : undefined}
          aria-expanded={albumsOpen}
          className={`nav-item album-toggle ${albumsOpen || selectedAlbum ? "active" : ""}`}
          onClick={onToggleAlbums}
          type="button"
          whileHover={reduceMotion ? undefined : { x: 2 }}
          whileTap={reduceMotion ? undefined : { scale: 0.985 }}
          transition={motionSprings.tactile}
        >
          <Icon name="albums" size={19} />
          <span>{selectedAlbum ? "Ausgewähltes Album" : "Alle Alben"}</span>
          <motion.span animate={{ rotate: albumsOpen ? -90 : 90 }} transition={motionSprings.pill}>
            <Icon className="tree-chevron" name="chevron" size={15} />
          </motion.span>
        </motion.button>
        {albumsOpen && (
          <motion.div aria-label="Alben" className="album-tree" variants={staggerList} initial="hidden" animate="visible">
            {albumsLoading ? (
              <span className="sidebar-empty" role="status">Alben werden geladen …</span>
            ) : albums.length ? (
              <AlbumTree
                albums={albums}
                onDelete={onDeleteAlbum}
                onSelect={onSelectAlbum}
                selectedAlbum={selectedAlbum}
              />
            ) : (
              <span className="sidebar-empty">Noch keine Alben angelegt.</span>
            )}
          </motion.div>
        )}
      </nav>
    </aside>
  );
}

export { Sidebar };
