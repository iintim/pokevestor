"use client";

import { useEffect, useId, useRef, useState } from "react";

type CardArtProps = {
  src: string;
  alt: string;
  previewWidth?: number;
  previewHeight?: number;
  largeSrc?: string;
};

export function CardArt({
  src,
  alt,
  previewWidth = 480,
  previewHeight = 672,
  largeSrc,
}: CardArtProps) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const zoomSrc = largeSrc ?? src;

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="card-art-trigger"
        onClick={() => setOpen(true)}
        aria-label={`Enlarge ${alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={previewWidth} height={previewHeight} />
        <span className="card-art-trigger__hint">Tap to enlarge</span>
      </button>

      {open ? (
        <div
          className="card-lightbox"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={() => setOpen(false)}
        >
          <div className="card-lightbox__panel" onClick={(event) => event.stopPropagation()}>
            <div className="card-lightbox__bar">
              <p id={titleId} className="card-lightbox__title">
                {alt}
              </p>
              <button
                ref={closeRef}
                type="button"
                className="card-lightbox__close"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoomSrc} alt={alt} className="card-lightbox__img" />
          </div>
        </div>
      ) : null}
    </>
  );
}
