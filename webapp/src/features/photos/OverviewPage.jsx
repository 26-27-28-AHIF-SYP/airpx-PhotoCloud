import React from "react";
import { OverviewPhoto } from "../../components/OverviewPhoto.jsx";
import { Icon } from "../../components/Icon.jsx";

function OverviewPage({
  recentPhotos,
  onShowAllPhotos,
  onOpenPhoto,
  onUpload,
  loadImage,
}) {
  return (
    <section aria-label="Übersicht" className="overview-content">
      <section aria-labelledby="recent-photos-title" className="overview-section">
        <div className="overview-section-heading">
          <h2 id="recent-photos-title">Zuletzt hinzugefügte Medien</h2>
          <button
            className="overview-link"
            onClick={() => onShowAllPhotos("photos")}
            type="button"
          >
            Alle Fotos <Icon name="chevron" size={15} />
          </button>
        </div>
        {recentPhotos.length ? (
          <div className="overview-photo-grid">
            {recentPhotos.map((photo) => (
              <OverviewPhoto
                key={photo.id}
                loadImage={loadImage}
                onOpen={() => onOpenPhoto(photo)}
                photo={photo}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Icon name="photos" size={24} />
            <strong>Noch keine Fotos hochgeladen</strong>
            <button className="overview-link" onClick={onUpload} type="button">
              Fotos hochladen <Icon name="chevron" size={15} />
            </button>
          </div>
        )}
      </section>
    </section>
  );
}

export { OverviewPage };
