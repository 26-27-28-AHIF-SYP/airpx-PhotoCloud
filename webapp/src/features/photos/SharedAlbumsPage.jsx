import React from "react";
import { Icon } from "../../components/Icon.jsx";

function SharedAlbumsPage() {
  return (
    <section aria-labelledby="all-shared-albums-title" className="shared-library">
      <div className="shared-library-heading">
        <h2 id="all-shared-albums-title">Geteilte Alben</h2>
      </div>
      <div className="empty-state">
        <Icon name="shared" size={24} />
        <strong>Freigaben sind noch nicht mit dem Server verbunden</strong>
      </div>
    </section>
  );
}

export { SharedAlbumsPage };
