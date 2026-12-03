import React from "react";
import { OverviewPhoto } from "../../components/OverviewPhoto.jsx";
import { Icon } from "../../components/Icon.jsx";
import { recentlySharedAlbums } from "../../data/mockData.js";

function OverviewPage({
  recentPhotos,
  recentSharedPhotos,
  onShowAllPhotos,
  onOpenPhoto,
  loadImage,
  showSharedSection = true,
  showTags = true,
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
        <div className="overview-photo-grid">
          {recentPhotos.map((photo) => (
            <OverviewPhoto
              key={photo.id}
              loadImage={loadImage}
              onOpen={() => onOpenPhoto(photo)}
              photo={photo}
              showTags={showTags}
            />
          ))}
        </div>
      </section>

      {showSharedSection && (
        <section
          aria-labelledby="shared-photos-title"
          className="overview-section shared-photos-section"
        >
          <div className="overview-section-heading">
            <h2 id="shared-photos-title">Neu in geteilten Alben</h2>
            <button
              className="overview-link"
              onClick={() => onShowAllPhotos("shared")}
              type="button"
            >
              Alle geteilten Alben <Icon name="chevron" size={15} />
            </button>
          </div>
          <div className="overview-photo-grid">
            {recentSharedPhotos.map((photo) => (
              <OverviewPhoto
                key={photo.id}
                context={`${recentlySharedAlbums.find((album) => album.id === photo.sharedAlbumId)?.name ?? "Geteiltes Album"} · von ${photo.sharedBy}`}
                loadImage={loadImage}
                onOpen={() => onOpenPhoto(photo)}
                photo={photo}
                showTags={showTags}
              />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}

export { OverviewPage };
