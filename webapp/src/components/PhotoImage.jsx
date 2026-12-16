import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionSprings } from "../motion/motionConfig.js";

function PhotoImage({ photo, loadImage, onLoadError, sharedLayoutId, ...imageProps }) {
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

  if (sharedLayoutId) {
    return (
      <SharedPhotoImage
        imageProps={imageProps}
        imageRef={imageRef}
        sharedLayoutId={sharedLayoutId}
        source={source}
      />
    );
  }

  return <img {...imageProps} ref={imageRef} src={source || undefined} />;
}

function SharedPhotoImage({ imageProps, imageRef, sharedLayoutId, source }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.img
      {...imageProps}
      layoutId={sharedLayoutId}
      ref={imageRef}
      src={source || undefined}
      transition={reduceMotion ? { duration: 0.12 } : motionSprings.tactile}
    />
  );
}

export { PhotoImage };
