import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Volume2, VolumeX } from "lucide-react";

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/**
 * The clinic film on a pinned stage, built to the reference component:
 *
 *   ContainerScroll  → a tall scroll track (300svh)
 *   ContainerSticky  → the panel that pins for the whole track, on the blue stage
 *   ContainerInset   → clip-path inset 45% → 0, radius 1000px → 16px
 *   HeroVideo        → scale 0.7 → 1
 *   ContainerAnimated→ copy that lifts in, then drifts with the scroll
 *
 * Scroll progress is computed here and written to custom properties on the
 * track, so CSS owns the clip, radius, scale and offsets and React never
 * re-renders while scrolling. Starts muted so browser autoplay policies permit
 * immediate playback on fresh domains (such as Vercel), with a sound toggle in
 * the corner; only shows a tap-to-play prompt if playback is still blocked.
 */
export default function VideoBand({
  title = "Hear Connect, in under a minute.",
  copy = "A short introduction from the team, and what a first visit looks like — from the hearing test to being fitted with a device you have tried.",
  ctaLabel = "Book a hearing test",
  ctaTo = "/contact",
}) {
  const trackRef = useRef(null);
  const videoRef = useRef(null);
  const needsTapRef = useRef(false);
  const [muted, setMuted] = useState(true);
  const [needsTap, setNeedsTap] = useState(false);
  const [inView, setInView] = useState(false);
  const [revealed, setRevealed] = useState(false);

  // Scroll progress → the values the stage animates.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const apply = (p) => {
      const open = clamp(p / 0.8);
      track.style.setProperty("--p", p.toFixed(4));
      track.style.setProperty("--inset", `${(45 * (1 - open)).toFixed(2)}%`);
      track.style.setProperty("--radius", `${(1000 - 984 * p).toFixed(1)}px`);
      track.style.setProperty("--scale", (0.7 + 0.3 * open).toFixed(3));
      track.style.setProperty("--head-y", `${(80 * (1 - clamp((p - 0.2) / 0.6))).toFixed(1)}px`);
      track.style.setProperty("--cta-y", `${(-120 * (1 - clamp(p / 0.7))).toFixed(1)}px`);
    };

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      apply(1);
      return undefined;
    }

    let raf = 0;
    let lastP = -1;
    const update = () => {
      raf = 0;
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Skip DOM property writes while the track is well outside the viewport.
      if (rect.bottom < -vh || rect.top > vh * 2) return;
      // 0 when the track's top meets the viewport centre, 1 at its end.
      const nextP = clamp((0.5 * vh - rect.top) / Math.max(1, rect.height - 0.5 * vh));
      if (Math.abs(nextP - lastP) < 0.001) return;
      lastP = nextP;
      apply(nextP);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Reveal the copy and the action once the stage is on screen.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          setInView(true);
        } else {
          setInView(false);
        }
      },
      { threshold: 0.15 }
    );
    io.observe(track);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.defaultMuted = muted;
    video.muted = muted;
  }, [muted]);

  // Play muted by default so autoplay works without prior engagement on fresh domains.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    if (!inView || document.visibilityState !== "visible") {
      video.pause();
      return undefined;
    }

    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        if (!video.muted) {
          video.defaultMuted = true;
          video.muted = true;
          setMuted(true);
          video.play().catch(() => {
            needsTapRef.current = true;
            setNeedsTap(true);
          });
          return;
        }
        needsTapRef.current = true;
        setNeedsTap(true);
      });
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible" && !needsTapRef.current) {
        video.play().catch(() => {});
      } else if (document.visibilityState !== "visible") {
        video.pause();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [inView]);

  const toggleSound = () => {
    const video = videoRef.current;
    const next = !muted;
    setMuted(next);
    if (!video) return;
    needsTapRef.current = false;
    setNeedsTap(false);
    video.muted = next;
    video.play().catch(() => {});
  };

  const playWithSound = () => {
    const video = videoRef.current;
    if (!video) return;
    needsTapRef.current = false;
    setNeedsTap(false);
    setMuted(false);
    video.muted = false;
    video.play().catch(() => {});
  };

  return (
    <section className="video-band" aria-labelledby="video-band-title">
      <div
        className={revealed ? "video-band__track is-revealed" : "video-band__track"}
        ref={trackRef}
      >
        <div className="video-band__sticky">
          <div className="video-band__panel">
            <div className="video-band__head">
              <h2 id="video-band-title">{title}</h2>
              {copy ? <p>{copy}</p> : null}
            </div>

            <div className="video-band__inset">
              <video
                ref={videoRef}
                autoPlay
                loop
                playsInline
                muted={muted}
                preload="metadata"
                disablePictureInPicture
                aria-label="Hear Connect introduction film"
                onPlaying={() => setNeedsTap(false)}
              >
                <source src="/media/video/hear-connect-intro.mp4" type="video/mp4" />
                Your browser cannot play this video. You can{" "}
                <a href="/media/video/hear-connect-intro.mp4">watch it here instead</a>.
              </video>

              {needsTap ? (
                <button className="video-band__tap" type="button" onClick={playWithSound}>
                  <Play size={18} aria-hidden="true" />
                  Play with sound
                </button>
              ) : null}

              <button
                className="video-band__sound"
                type="button"
                onClick={toggleSound}
                aria-pressed={!muted}
                aria-label={muted ? "Turn sound on" : "Mute video"}
                title={muted ? "Turn sound on" : "Mute video"}
              >
                {muted ? (
                  <VolumeX size={18} aria-hidden="true" />
                ) : (
                  <Volume2 size={18} aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="video-band__cta">
              <Link className="button button--light" to={ctaTo}>
                {ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
