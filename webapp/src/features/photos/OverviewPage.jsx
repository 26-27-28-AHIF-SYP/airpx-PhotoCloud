import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { OverviewPhoto } from "../../components/OverviewPhoto.jsx";
import { Icon } from "../../components/Icon.jsx";
import { CountUp } from "../../components/CountUp.jsx";
import { formatBytes } from "../../utils/albumUtils.js";
import { motionSprings, staggerItem, staggerList } from "../../motion/motionConfig.js";

function OverviewPage({
  recentPhotos,
  username,
  photoCount,
  storageBytes,
  albumsCount,
  onShowAllPhotos,
  onOpenPhoto,
  onUpload,
  onDropFiles,
  loadImage,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const reduceMotion = useReducedMotion();

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    onDropFiles(event.dataTransfer.files);
  };

  return (
    <motion.section aria-label="Übersicht" className="overview-content" variants={staggerList} initial="hidden" animate="visible">
      <motion.section
        aria-labelledby="overview-greeting"
        className={`overview-hero ${isDragging ? "is-dragging" : ""}`}
        onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        variants={staggerItem}
      >
        <motion.span
          aria-hidden="true"
          className="overview-hero-orb overview-hero-orb--coral"
          animate={reduceMotion ? undefined : { x: [0, 14, 0], y: [0, -9, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.span
          aria-hidden="true"
          className="overview-hero-orb overview-hero-orb--peach"
          animate={reduceMotion ? undefined : { x: [0, -12, 0], y: [0, 11, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="overview-hero-copy">
          <p className="public-kicker">DEINE PHOTOCLOUD</p>
          <h2 id="overview-greeting">Hallo, {username}.</h2>
          <p>Deine Fotomomente, ganz nah. Was möchtest du heute festhalten?</p>
        </div>
        <motion.button
          className="overview-upload-cta"
          onClick={onUpload}
          type="button"
          whileHover={reduceMotion ? undefined : { y: -3, scale: 1.012 }}
          whileTap={reduceMotion ? undefined : { scale: 0.985 }}
          transition={motionSprings.tactile}
        >
          <span className="overview-upload-icon"><Icon name="upload" size={21} /></span>
          <span className="overview-upload-copy">
            <strong>{isDragging ? "Hier loslassen" : "Fotos hinzufügen"}</strong>
            <span>JPEG, PNG oder WebP · auswählen oder hier ablegen</span>
          </span>
          <span aria-hidden="true" className="overview-upload-arrow"><Icon name="chevron" size={18} /></span>
        </motion.button>
        <span className="overview-hero-spark overview-hero-spark--one" aria-hidden="true" />
        <span className="overview-hero-spark overview-hero-spark--two" aria-hidden="true" />
      </motion.section>

      <motion.div aria-label="Bibliotheksübersicht" className="overview-stats" variants={staggerList}>
        <motion.article className="overview-stat overview-stat--photos" variants={staggerItem}>
          <span className="overview-stat-icon"><Icon name="photos" size={18} /></span>
          <span className="overview-stat-copy"><span>In deiner Sammlung</span><strong><CountUp label="Fotos" value={photoCount} /></strong><span>Fotos</span></span>
        </motion.article>
        <motion.article className="overview-stat overview-stat--storage" variants={staggerItem}>
          <span className="overview-stat-icon"><Icon name="storage" size={18} /></span>
          <span className="overview-stat-copy"><span>Gesamtgröße</span><strong>{formatBytes(storageBytes)}</strong><span>Speicher belegt</span></span>
        </motion.article>
        <motion.article className="overview-stat overview-stat--albums" variants={staggerItem}>
          <span className="overview-stat-icon"><Icon name="albums" size={18} /></span>
          <span className="overview-stat-copy"><span>Sortiert in</span><strong><CountUp label="Alben" value={albumsCount} /></strong><span>Alben</span></span>
        </motion.article>
      </motion.div>

      <motion.section aria-labelledby="recent-photos-title" className="overview-section" variants={staggerItem}>
        <div className="overview-section-heading">
          <div>
            <p className="overview-section-kicker">DEINE SAMMLUNG</p>
          <h2 id="recent-photos-title">Zuletzt hinzugefügte Medien</h2>
          </div>
          <button
            className="overview-link"
            onClick={() => onShowAllPhotos("photos")}
            type="button"
          >
            Alle Fotos <Icon name="chevron" size={15} />
          </button>
        </div>
        {recentPhotos.length ? (
          <motion.div className="overview-photo-grid" variants={staggerList} initial="hidden" animate="visible">
            {recentPhotos.map((photo) => (
              <OverviewPhoto
                key={photo.id}
                loadImage={loadImage}
                onOpen={() => onOpenPhoto(photo)}
                photo={photo}
              />
            ))}
          </motion.div>
        ) : (
          <motion.div className="overview-empty-state" variants={staggerItem}>
            <span aria-hidden="true" className="overview-empty-art"><Icon name="photos" size={29} /></span>
            <strong>Der Anfang deiner Sammlung</strong>
            <p>Hier erscheinen deine neuesten Fotos. Lade dein erstes Erinnerungsstück hoch.</p>
            <button className="ui-button" onClick={onUpload} type="button">
              <Icon name="upload" size={17} /> Erstes Foto hinzufügen
            </button>
          </motion.div>
        )}
      </motion.section>
    </motion.section>
  );
}

export { OverviewPage };
