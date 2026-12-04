'use client';

import Image, { type ImageLoader } from 'next/image';
import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { type PhotoDetailFields, PhotoDetails } from '@/components/PhotoDetails';

export type CarouselSlide = {
  /** The photo's slug: used in the URL hash, e.g. /projects/fabrica#fabrica-12. */
  id: string;
  /** Sanity CDN URL with the Studio crop applied but no size; the loader adds the width. */
  src: string;
  alt: string;
  /** Pixel size after the crop. */
  width: number;
  height: number;
  lqip?: string;
  details: PhotoDetailFields;
  description?: string;
};

/** Sizes images on Sanity's CDN (the URL is already a Sanity URL) rather than through Next. */
const sanityLoader: ImageLoader = ({ src, width, quality }) => {
  const url = new URL(src);
  url.searchParams.set('w', String(width));
  url.searchParams.set('fit', 'max');
  url.searchParams.set('auto', 'format');
  if (quality) url.searchParams.set('q', String(quality));
  return url.toString();
};

const ZOOM_SCALE = 2.5;
/** Thumbnail height in px on wide screens (CSS sets it; this sizes the image request). */
const THUMB_HEIGHT = 96;
const SWIPE_THRESHOLD = 50;

/**
 * A project's photos one at a time. ← / → keys, swipe, the prev/next buttons
 * or the thumbnails move between photos; clicking the photo opens it
 * full-screen over a dimmed page, where another click zooms in at that point.
 *
 * The URL hash names the current photo, so the home grid can link to a photo
 * within its project and any photo can be shared.
 */
export function ProjectCarousel({ title, slides }: { title: string; slides: CarouselSlide[] }) {
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const count = slides.length;
  const slide = slides[index];

  const go = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(next, 0), count - 1);
      setIndex(clamped);
      // Keep the URL pointing at this photo, without adding history entries.
      window.history.replaceState(window.history.state, '', `#${slides[clamped].id}`);
    },
    [count, slides],
  );

  // Open on the photo named in the URL hash, and follow later hash changes.
  useEffect(() => {
    function fromHash() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const found = slides.findIndex((item) => item.id === id);
      if (found >= 0) setIndex(found);
      return found >= 0;
    }
    // Landing on /projects/<slug>#<photo> (e.g. from far down the home grid)
    // can leave the page scrolled; start at the top so the header and photo show.
    if (fromHash()) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    }
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [slides]);

  // ← / → work both in the carousel and in the zoom view.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea')) return;
      if (event.key === 'ArrowLeft') go(index - 1);
      else if (event.key === 'ArrowRight') go(index + 1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [go, index]);

  // Swipe on the photo to move; a tap (no real movement) opens the zoom view.
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);
  function onPointerDown(event: PointerEvent) {
    swipeStart.current = event.clientX;
    swiped.current = false;
  }
  function onPointerUp(event: PointerEvent) {
    if (swipeStart.current === null) return;
    const dx = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) < SWIPE_THRESHOLD) return;
    swiped.current = true;
    go(dx < 0 ? index + 1 : index - 1);
  }
  function onImageClick() {
    if (swiped.current) return;
    setZoomOpen(true);
  }

  // Keep the current thumbnail in view, scrolling the strip only (never the page).
  const thumbsRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[index] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({
      left:
        thumb.getBoundingClientRect().left -
        strip.getBoundingClientRect().left +
        strip.scrollLeft -
        strip.clientWidth / 2 +
        thumb.clientWidth / 2,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }, [index]);

  if (!slide) return null;

  return (
    <section className="carousel" aria-roledescription="carousel" aria-label={title}>
      <div className="carousel-frame">
        <button
          type="button"
          className="carousel-arrow"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Previous photo"
        >
          <Chevron direction="left" />
        </button>

        <div className="carousel-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
          {slides.map((item, i) =>
            // Only the current photo and its neighbours are rendered. The
            // neighbours load eagerly, hidden, so moving to them is instant.
            Math.abs(i - index) <= 1 ? (
              // biome-ignore lint/a11y/useSemanticElements: a carousel slide is a group (WAI-ARIA carousel pattern), not a form <fieldset>
              <div
                key={item.id}
                className="carousel-slide"
                hidden={i !== index}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}`}
              >
                <button
                  type="button"
                  className="carousel-zoom-trigger"
                  onClick={onImageClick}
                  aria-label={`View full screen: ${item.alt}`}
                  tabIndex={i === index ? 0 : -1}
                >
                  <Image
                    loader={sanityLoader}
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 1600px) 100vw, 1600px"
                    className="carousel-image"
                    loading="eager"
                    priority={i === index}
                    placeholder={item.lqip ? 'blur' : 'empty'}
                    blurDataURL={item.lqip}
                    draggable={false}
                  />
                </button>
              </div>
            ) : null,
          )}
        </div>

        <button
          type="button"
          className="carousel-arrow"
          onClick={() => go(index + 1)}
          disabled={index === count - 1}
          aria-label="Next photo"
        >
          <Chevron direction="right" />
        </button>
      </div>

      <p className="carousel-counter" aria-live="polite">
        {index + 1} / {count}
      </p>

      <div className="carousel-caption">
        <PhotoDetails photo={slide.details} />
        {slide.description && <p className="carousel-description">{slide.description}</p>}
      </div>

      {count > 1 && (
        <ol className="carousel-thumbs" ref={thumbsRef} aria-label="All photos">
          {slides.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                className="carousel-thumb"
                onClick={() => go(i)}
                aria-label={`Photo ${i + 1} of ${count}`}
                aria-current={i === index ? 'true' : undefined}
              >
                {/* The photo's own shape, not a square crop. */}
                <Image
                  loader={sanityLoader}
                  src={item.src}
                  alt=""
                  width={Math.round((THUMB_HEIGHT * item.width) / item.height)}
                  height={THUMB_HEIGHT}
                  sizes={`${Math.round((THUMB_HEIGHT * item.width) / item.height)}px`}
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ol>
      )}

      <ZoomView
        slide={slide}
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        position={`${index + 1} / ${count}`}
        onPrev={index > 0 ? () => go(index - 1) : undefined}
        onNext={index < count - 1 ? () => go(index + 1) : undefined}
      />
    </section>
  );
}

/**
 * The photo full-screen over a dimmed page, in a native <dialog> (focus is
 * trapped and Esc closes it). Click the photo to zoom in at that point and
 * move the pointer to pan; click again to zoom back out.
 */
function ZoomView({
  slide,
  open,
  onClose,
  position,
  onPrev,
  onNext,
}: {
  slide: CarouselSlide;
  open: boolean;
  onClose: () => void;
  position: string;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;

    // Stop the page behind from scrolling while the zoom view is open.
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, [open]);

  // Each photo starts zoomed out.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when the photo changes
  useEffect(() => setZoomed(false), [slide.id, open]);

  function originFrom(event: { clientX: number; clientY: number; currentTarget: Element }) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(Math.max(((event.clientX - rect.left) / rect.width) * 100, 0), 100),
      y: Math.min(Math.max(((event.clientY - rect.top) / rect.height) * 100, 0), 100),
    };
  }

  function onImageClick(event: MouseEvent<HTMLImageElement>) {
    if (!zoomed) setOrigin(originFrom(event));
    setZoomed((value) => !value);
  }

  function onImagePointerMove(event: PointerEvent<HTMLImageElement>) {
    if (zoomed) setOrigin(originFrom(event));
  }

  // Clicks on the dark area around the photo close the view.
  function onDialogClick(event: MouseEvent<HTMLDialogElement>) {
    const target = event.target as HTMLElement;
    if (target === event.currentTarget || target.hasAttribute('data-zoom-backdrop')) onClose();
  }

  const imageStyle = {
    transformOrigin: `${origin.x}% ${origin.y}%`,
    '--zoom-scale': ZOOM_SCALE,
  } as CSSProperties;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Esc closes via the dialog's own cancel event
    <dialog
      ref={dialogRef}
      className="zoom"
      aria-label="Photo, full screen"
      onClose={onClose}
      onClick={onDialogClick}
    >
      <button type="button" className="zoom-close" onClick={onClose} aria-label="Close">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>

      {open && (
        <figure className="zoom-figure" data-zoom-backdrop>
          <Image
            key={slide.id}
            loader={sanityLoader}
            src={slide.src}
            alt={slide.alt}
            width={slide.width}
            height={slide.height}
            // Full resolution: zooming in needs every pixel.
            sizes={`${slide.width}px`}
            className="zoom-image"
            data-zoomed={zoomed}
            style={imageStyle}
            onClick={onImageClick}
            onPointerMove={onImagePointerMove}
            placeholder={slide.lqip ? 'blur' : 'empty'}
            blurDataURL={slide.lqip}
            draggable={false}
          />
        </figure>
      )}

      <p className="zoom-position">{position}</p>
      {onPrev && (
        <button
          type="button"
          className="zoom-nav zoom-nav--prev"
          onClick={onPrev}
          aria-label="Previous photo"
        >
          <Chevron direction="left" />
        </button>
      )}
      {onNext && (
        <button
          type="button"
          className="zoom-nav zoom-nav--next"
          onClick={onNext}
          aria-label="Next photo"
        >
          <Chevron direction="right" />
        </button>
      )}
    </dialog>
  );
}

/** A small, thin chevron that takes the text colour. */
function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
