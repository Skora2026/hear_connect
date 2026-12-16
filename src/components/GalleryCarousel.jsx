import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GALLERY } from "../gallery.js";

export default function GalleryCarousel({
  items = GALLERY,
  id = "gallery-carousel",
  standalone = false,
  title = "Inside Hear Connect, Greater Noida West.",
  subtitle = "Sound-treated audiometry, speech therapy rooms, and the fitting desk where every assessment and trial takes place.",
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef(null);
  const thumbsRef = useRef(null);
  const slides = items.length ? items : GALLERY;
  const active = slides[activeIndex] || slides[0];
  const headingId = `${id}-heading`;

  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.querySelector(".is-active");
    if (!strip || !thumb) return;
    if (strip.scrollWidth - strip.clientWidth < 4) return;

    const stripBox = strip.getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    const left = thumbBox.left - stripBox.left + strip.scrollLeft;
    const target = left - (strip.clientWidth - thumbBox.width) / 2;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    strip.scrollTo({
      left: Math.max(0, target),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [activeIndex]);

  function go(delta) {
    setActiveIndex((index) => (index + delta + slides.length) % slides.length);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(slides.length - 1);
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
    if (Math.abs(diff) > 40) go(diff > 0 ? 1 : -1);
  }

  return (
    <section
      className={`section gallery-carousel-section${standalone ? " gallery-carousel-section--page" : ""}`}
      aria-labelledby={headingId}
    >
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow eyebrow--light">Clinic gallery</span>
          <h2 id={headingId}>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>

        <div
          className="gallery-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Clinic photo gallery"
          tabIndex={0}
          onKeyDown={handleKeyDown}
        >
          <div
            className="gallery-carousel__viewport"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="gallery-carousel__track"
              style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
            >
              {slides.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <figure
                    key={item.src}
                    className={`gallery-carousel__slide${isActive ? " is-active" : ""}`}
                    aria-hidden={!isActive}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${index + 1} of ${slides.length}: ${item.title}`}
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      width={item.width || 1600}
                      height={item.height || 1200}
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchpriority={index === 0 ? "high" : "low"}
                      style={item.position ? { objectPosition: item.position } : undefined}
                    />
                  </figure>
                );
              })}
            </div>

            <span className="gallery-carousel__counter">
              {activeIndex + 1} / {slides.length}
            </span>

            <button
              type="button"
              className="gallery-carousel__nav gallery-carousel__nav--prev"
              onClick={() => go(-1)}
              aria-label="Previous photo"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gallery-carousel__nav gallery-carousel__nav--next"
              onClick={() => go(1)}
              aria-label="Next photo"
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>

          <div className="gallery-carousel__meta">
            <span className="gallery-carousel__badge">{active.category}</span>
            <p className="gallery-carousel__title" aria-live="polite">
              {active.title}
            </p>
            <p className="sr-only">{active.caption}</p>
          </div>

          <div
            className="gallery-carousel__thumbs"
            role="tablist"
            aria-label="Choose a clinic photo"
            ref={thumbsRef}
          >
            {slides.map((item, index) => (
              <button
                key={item.src}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                className={`gallery-carousel__thumb${index === activeIndex ? " is-active" : ""}`}
                onClick={() => setActiveIndex(index)}
                aria-label={`${item.title} (${index + 1} of ${slides.length})`}
              >
                <img
                  src={item.src}
                  alt=""
                  width={160}
                  height={120}
                  loading="lazy"
                  style={item.position ? { objectPosition: item.position } : undefined}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
