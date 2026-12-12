import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GALLERY } from "../gallery.js";

const AUTO_ADVANCE_MS = 4500;

export default function GalleryCarousel({
  title = "Inside Hear Connect, Greater Noida West.",
  subtitle = "Sound-treated audiometry, speech therapy rooms, and the fitting desk where every assessment and trial takes place.",
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const step = (delta) => {
    setActiveIndex((i) => (i + delta + GALLERY.length) % GALLERY.length);
  };

  useEffect(() => {
    if (isPaused) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % GALLERY.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  }

  function handleTouchStart(event) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current == null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(diff) > 40) step(diff > 0 ? 1 : -1);
  }

  return (
    <section
      className="section section--paper gallery-carousel-section"
      aria-labelledby="gallery-carousel-heading"
    >
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">Clinic gallery</span>
            <h2 id="gallery-carousel-heading">{title}</h2>
          </div>
          {subtitle && <p>{subtitle}</p>}
        </div>

        <div
          className="gallery-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Clinic photo gallery"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
          }}
        >
          <div
            className="gallery-carousel__viewport"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {GALLERY.map((item, index) => {
              const active = index === activeIndex;
              return (
                <figure
                  key={item.src}
                  className={`gallery-carousel__slide${active ? " is-active" : ""}`}
                  aria-hidden={!active}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading={index === 0 ? "eager" : "lazy"}
                    width={1600}
                    height={1200}
                  />
                  <figcaption className="gallery-carousel__caption">
                    <span className="gallery-carousel__badge">{item.title}</span>
                    <p className="gallery-carousel__title">{item.caption}</p>
                  </figcaption>
                </figure>
              );
            })}

            <span className="gallery-carousel__counter" aria-live="polite">
              {activeIndex + 1} / {GALLERY.length}
            </span>

            <button
              type="button"
              className="gallery-carousel__nav gallery-carousel__nav--prev"
              onClick={() => step(-1)}
              aria-label="Previous photo"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gallery-carousel__nav gallery-carousel__nav--next"
              onClick={() => step(1)}
              aria-label="Next photo"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>

          <div className="gallery-carousel__thumbs" role="tablist" aria-label="Choose a clinic photo">
            {GALLERY.map((item, index) => (
              <button
                key={item.src}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                className={`gallery-carousel__thumb${index === activeIndex ? " is-active" : ""}`}
                onClick={() => setActiveIndex(index)}
                aria-label={`${item.title} (${index + 1} of ${GALLERY.length})`}
              >
                <img src={item.src} alt="" width={160} height={120} loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
