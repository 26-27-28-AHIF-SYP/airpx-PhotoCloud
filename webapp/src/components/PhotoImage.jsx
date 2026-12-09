import React, { useEffect, useRef, useState } from "react";

function PhotoImage({ photo, loadImage, onLoadError, ...imageProps }) {
  const imageRef = useRef(null);
  const errorHandler = useRef(onLoadError);
  const [source, setSource] = useState(photo.image ?? "");

  useEffect(() => {
    errorHandler.current = onLoadError;
  }, [onLoadError]);

  useEffect(() => {
    setSource(photo.image ?? "");
    if (photo.image || !loadImage) return undefined;

    const controller = new AbortController();
    let objectUrl;
    let observer;

    const load = () => {
      loadImage(photo.id, { signal: controller.signal })
        .then((blob) => {
          if (controller.signal.aborted) return;
          objectUrl = URL.createObjectURL(blob);
          setSource(objectUrl);
        })
        .catch((error) => {
          if (controller.signal.aborted) return;
          if (errorHandler.current) errorHandler.current(error);
          else console.error(`Could not load photo ${photo.id}.`, error);
        });
    };

    if (typeof IntersectionObserver === "undefined" || !imageRef.current) {
      load();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            load();
          }
        },
        { rootMargin: "200px" },
      );
      observer.observe(imageRef.current);
    }

    return () => {
      controller.abort();
      observer?.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [loadImage, photo.id, photo.image]);

  return <img {...imageProps} ref={imageRef} src={source || undefined} />;
}

export { PhotoImage };
