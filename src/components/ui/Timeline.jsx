import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

/* Horizontal scroll timeline.
   The stage sticks to the viewport, the track slides sideways and each step
   draws its stem, pops its dot and reveals its copy as it reaches the middle
   of the screen. Below 1000px, or when the visitor asks for less motion, the
   same markup becomes a plain sideways scroller. */

const DESKTOP = "(min-width: 1000px) and (prefers-reduced-motion: no-preference)";

export default function Timeline({ eyebrow, title, action, items = [], foot }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const viewport = track.parentElement;
    const cards = Array.from(track.querySelectorAll(".htl__item"));
    const query = window.matchMedia(DESKTOP);
    const travel = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    // A little over one pixel of scroll per pixel of travel, so the slide
    // finishes just before the stage releases.
    const setHeight = () => {
      section.style.height = window.innerHeight + travel() * 1.15 + "px";
    };

    let ctx = null;
    let splits = [];
    let timers = [];

    const build = () => {
      if (ctx || !query.matches) return;
      setHeight();

      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            // Read from the live layout, so a late image above the section
            // cannot leave the scrub behind.
            start: () => section.getBoundingClientRect().top + window.scrollY,
            end: () =>
              section.getBoundingClientRect().top +
              window.scrollY +
              section.offsetHeight -
              window.innerHeight,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        tl.to(track, { x: () => -travel(), duration: 1 }, 0).to(
          track,
          { "--htl-line": 1, duration: 1 },
          0
        );

        // Split the copy and hide every piece before any step is shown.
        const steps = cards.map((card) => {
          const dot = card.querySelector(".htl__dot");
          const stem = card.querySelector(".htl__stem");
          const title = new SplitText(card.querySelector("h3"), {
            type: "lines",
            mask: "lines",
          });
          const copy = new SplitText(card.querySelector("p"), {
            type: "lines",
            mask: "lines",
          });
          splits.push(title, copy);

          gsap.set(dot, { scale: 0 });
          gsap.set(stem, { scaleY: 0, transformOrigin: "bottom center" });
          gsap.set([title.lines, copy.lines], { yPercent: 115 });

          return { card, dot, stem, title, copy };
        });

        // A step whose left edge is already on screen at the pin cannot arrive
        // sideways, so it draws while the section rises into view. The rest
        // draw as they slide in.
        const px = travel() || 1;
        const rising = [];
        const sliding = [];
        steps.forEach((step) => {
          const at = (step.card.offsetLeft - viewport.clientWidth * 0.92) / px;
          if (at > 0.02) sliding.push({ step, at: Math.min(at, 0.8) });
          else rising.push(step);
        });

        sliding.forEach(({ step, at }) => {
          tl.to(step.dot, { scale: 1, duration: 0.05, ease: "back.out(2)" }, at)
            .to(step.stem, { scaleY: 1, duration: 0.09, ease: "power2.out" }, at)
            .to(
              step.title.lines,
              { yPercent: 0, duration: 0.1, stagger: 0.012, ease: "power2.out" },
              at + 0.01
            )
            .to(
              step.copy.lines,
              { yPercent: 0, duration: 0.12, stagger: 0.008, ease: "power2.out" },
              at + 0.04
            );
        });

        if (rising.length) {
          const intro = gsap.timeline({
            defaults: { ease: "power2.out" },
            scrollTrigger: { trigger: section, start: "top 35%", once: true },
          });
          rising.forEach((step, index) => {
            const at = index * 0.17;
            intro
              .to(step.dot, { scale: 1, duration: 0.34, ease: "back.out(2.2)" }, at)
              .to(step.stem, { scaleY: 1, duration: 0.42 }, at + 0.04)
              .to(step.title.lines, { yPercent: 0, duration: 0.5, stagger: 0.05 }, at + 0.1)
              .to(step.copy.lines, { yPercent: 0, duration: 0.55, stagger: 0.04 }, at + 0.22);
          });
        }
      }, section);

      // Photos and webfonts above the section finish loading after mount and
      // push it down the page, so measure again once they have settled.
      timers = [300, 1200, 2500].map((ms) =>
        setTimeout(() => {
          setHeight();
          ScrollTrigger.refresh();
        }, ms)
      );
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!ctx) return;
          setHeight();
          ScrollTrigger.refresh();
        });
      }
    };

    const destroy = () => {
      if (!ctx) return;
      timers.forEach(clearTimeout);
      timers = [];
      splits.forEach((split) => split.revert());
      splits = [];
      ctx.revert();
      ctx = null;
      section.style.height = "";
    };

    const onResize = () => {
      if (!query.matches) {
        destroy();
        return;
      }
      if (!ctx) build();
      setHeight();
      ScrollTrigger.refresh();
    };

    build();
    query.addEventListener("change", onResize);
    window.addEventListener("resize", onResize);

    return () => {
      query.removeEventListener("change", onResize);
      window.removeEventListener("resize", onResize);
      destroy();
    };
  }, []);

  return (
    <section className="section--ink htl" ref={sectionRef}>
      <div className="htl__pinned">
        <div className="wrap htl__head">
          <div className="htl__head-copy">
            <span className="eyebrow eyebrow--light">{eyebrow}</span>
            <h2>{title}</h2>
          </div>
          {action}
        </div>

        <div className="htl__viewport">
          <ol className="htl__track" ref={trackRef}>
            {items.map((item, index) => {
              const Icon = item.icon;
              return (
                <li className="htl__item" key={item.key}>
                  <div className="htl__card">
                    <span className="htl__ghost" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="htl__meta">
                      <span className="htl__step">
                        {Icon && <Icon size={15} strokeWidth={1.7} aria-hidden="true" />}
                        <small>{String(index + 1).padStart(2, "0")}</small>
                      </span>
                      <span className="htl__time">{item.meta}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                  <span className="htl__stem" aria-hidden="true" />
                  <span className="htl__dot" aria-hidden="true" />
                </li>
              );
            })}
          </ol>
        </div>

        {foot && <div className="wrap htl__foot">{foot}</div>}
      </div>
    </section>
  );
}
