import React from "react";
import { SharedAlbumCard } from "../../components/SharedAlbumCard.jsx";
import { recentlySharedAlbums } from "../../data/mockData.js";

function SharedAlbumsPage({ onOpenAlbum }) {
  return (
          <section aria-labelledby="all-shared-albums-title" className="shared-library">
            <div className="shared-library-heading">
              <h2 id="all-shared-albums-title">Alle geteilten Alben</h2>
              <span>{recentlySharedAlbums.length} Alben</span>
            </div>
            <div className="shared-library-grid">
              {recentlySharedAlbums.map((album) => (
                <SharedAlbumCard
                  album={album}
                  key={album.id}
                  onOpen={() => onOpenAlbum(album.id)}
                />
              ))}
            </div>
          </section>
  );
}

export { SharedAlbumsPage };
