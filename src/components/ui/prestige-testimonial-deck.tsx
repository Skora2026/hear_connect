"use client";

// Prestige UI (prestigeui.com), MIT License. Source: https://github.com/vora-aryan/Prestige-UI/blob/main/components/prestigeui/testimonial-deck.tsx

import * as React from "react";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export type TestimonialTone = "blue" | "amber" | "navy";

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  company?: string;
  /** Square photo, shown round. */
  avatar?: string;
  /** 1 to 5. */
  rating?: number;
  /** Link to the verified source review (e.g. Google Maps). */
  href?: string;
  /** Optional card accent palette. */
  tone?: TestimonialTone;
};

export interface TestimonialDeckProps {
  items: Testimonial[];
  /** Accessible name for the deck. */
  label?: string;
  /** Auto-advance interval in ms (0 disables auto-looping). */
  autoPlayMs?: number;
  className?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const;
const SPRING = { type: "spring", stiffness: 380, damping: 32, mass: 0.9 } as const;
/** How many cards show in the stack. */
const DEPTH = 3;
/** Past this distance or speed, a drag throws the card. */
const THROW_DISTANCE = 110;
const THROW_SPEED = 600;
const TONES: TestimonialTone[] = ["blue", "amber", "navy"];

const subscribeReduce = (cb: () => void) => {
  const m = window.matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/* ------------------------------------------------------------------ */
/*  One card's face                                                    */
/* ------------------------------------------------------------------ */

function Face({ item, interactive = true }: { item: Testimonial; interactive?: boolean }) {
  const who = [item.role, item.company].filter(Boolean).join(", ");
  const initials = item.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();

  return (
    <div className="hc-deck__face flex h-full flex-col p-7 sm:p-10">
      <div className="hc-deck__top">
        {item.rating ? (
          <div className="hc-deck__stars flex items-center gap-0.5" aria-label={`Rated ${item.rating} out of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                aria-hidden
                className={cn(
                  "hc-deck__star size-4",
                  i < item.rating!
                    ? "hc-deck__star--on fill-foreground text-foreground"
                    : "hc-deck__star--off fill-foreground/15 text-transparent",
                )}
              />
            ))}
          </div>
        ) : null}
        <span className="hc-deck__verified">Verified Google Review</span>
      </div>

      <blockquote className="hc-deck__quote text-pretty text-foreground">
        &ldquo;{item.quote}&rdquo;
      </blockquote>

      <figcaption className="hc-deck__author mt-auto flex items-center gap-3 pt-7">
        {item.avatar ? (
          <img
            src={item.avatar}
            alt=""
            draggable={false}
            className="hc-deck__avatar size-11 shrink-0 rounded-full object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.06)]"
          />
        ) : (
          <span aria-hidden="true" className="hc-deck__monogram">
            {initials || "H"}
          </span>
        )}
        <span className="hc-deck__meta grid min-w-0">
          <span className="hc-deck__name truncate font-medium text-foreground">{item.name}</span>
          {who && <span className="hc-deck__role truncate text-muted-foreground">{who}</span>}
        </span>

        {item.href && (
          <a
            href={item.href}
            target="_blank"
            rel="noreferrer"
            tabIndex={interactive ? undefined : -1}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="hc-deck__source"
          >
            Check on Google <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </figcaption>
    </div>
  );
}

const surface = "hc-deck__surface rounded-2xl";

/* ------------------------------------------------------------------ */
/*  Card in the stack                                                  */
/* ------------------------------------------------------------------ */

type Motion = { dir: 1 | -1; back: boolean };

function DeckCard({
  item,
  tone,
  depth,
  tilt,
  reduce,
  move,
  onThrow,
  onDragState,
}: {
  item: Testimonial;
  tone: TestimonialTone;
  depth: number;
  /** Which way this card leans while it waits in the stack. */
  tilt: 1 | -1;
  reduce: boolean;
  /** The move that put this card here: thrown forward, or brought back. */
  move: Motion;
  onThrow: (dir: 1 | -1) => void;
  onDragState: (dragging: boolean) => void;
}) {
  const top = depth === 0;
  const x = useMotionValue(0);
  // The card turns a little as it is dragged, like one held at the bottom.
  const rotate = useTransform(x, [-240, 0, 240], reduce ? [0, 0, 0] : [-9, 0, 9]);

  // Keep `x: 0` explicit in `rest` so cards entering from `x = ±420` (Prev) always animate cleanly to center in Motion 15.
  const rest = reduce
    ? { opacity: depth < DEPTH ? 1 : 0, x: 0, scale: 1, y: 0, rotate: 0 }
    : { opacity: 1, x: 0, scale: 1 - depth * 0.045, y: depth * 14, rotate: top ? 0 : tilt * (1.2 + depth * 0.6) };

  return (
    <motion.div
      aria-hidden={!top}
      {...(top ? {} : { inert: "" as unknown as boolean })}
      custom={move}
      initial="enter"
      animate={rest}
      exit="exit"
      variants={{
        enter: (m: Motion) =>
          m.back && !reduce
            ? // Comes back from the side the button throws cards to.
              { opacity: 0, x: m.dir * 420, rotate: m.dir * 12, scale: 1, y: 0 }
            : { opacity: 0, x: 0, scale: 1 - DEPTH * 0.045, y: DEPTH * 14, rotate: tilt * 2.4 },
        exit: (m: Motion) =>
          reduce
            ? { opacity: 0, transition: { duration: 0.2 } }
            : m.back
              ? { opacity: 0, x: 0, scale: 1 - DEPTH * 0.045, y: DEPTH * 14, transition: { duration: 0.3, ease: EASE } }
              : { opacity: 0, x: m.dir * 480, rotate: m.dir * 14, transition: { duration: 0.45, ease: EASE } },
      }}
      transition={reduce ? { duration: 0.25 } : SPRING}
      style={{ zIndex: DEPTH - depth, originX: 0.5, originY: 1 }}
      className="hc-deck__layer absolute inset-x-0 top-0 bottom-[28px] origin-bottom"
    >
      <motion.figure
        drag={top ? "x" : false}
        dragSnapToOrigin
        dragElastic={0.85}
        dragTransition={{ bounceStiffness: 420, bounceDamping: 30 }}
        onDragStart={() => onDragState(true)}
        onDragEnd={(_: unknown, info: PanInfo) => {
          onDragState(false);
          const d = info.offset.x;
          const v = info.velocity.x;
          if (Math.abs(d) > THROW_DISTANCE || Math.abs(v) > THROW_SPEED) {
            onThrow((Math.abs(v) > THROW_SPEED ? Math.sign(v) : Math.sign(d)) as 1 | -1);
          }
        }}
        style={{ x, rotate }}
        className={cn(
          "hc-deck__card relative h-full touch-pan-y select-none",
          surface,
          `hc-deck__surface--${tone}`,
          top ? "hc-deck__card--top cursor-grab active:cursor-grabbing" : "hc-deck__card--back pointer-events-none",
        )}
      >
        <Face item={item} interactive={top} />
      </motion.figure>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Deck                                                               */
/* ------------------------------------------------------------------ */

/**
 * A stack of quote cards. Drag or flick the top card away (or use the
 * buttons or arrow keys) and the next one lifts into place; it loops, so the
 * deck never runs out. The deck reserves the height of its longest quote,
 * so nothing below it moves.
 */
export function TestimonialDeck({
  items,
  label = "Testimonials",
  autoPlayMs = 3000,
  className,
}: TestimonialDeckProps) {
  const n = items.length;
  // `pos` counts every move, so each card in the stack gets a fresh key.
  const [pos, setPos] = React.useState(0);
  const [motionState, setMotionState] = React.useState<Motion>({ dir: -1, back: false });
  const [hovered, setHovered] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const reduce = React.useSyncExternalStore(
    subscribeReduce,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  const at = (k: number) => ((k % n) + n) % n;
  const current = at(pos);
  const visible = Math.min(DEPTH, n);

  const next = React.useCallback((dir: 1 | -1 = -1) => {
    setMotionState({ dir, back: false });
    setPos((p) => p + 1);
  }, []);

  const prev = React.useCallback(() => {
    setMotionState({ dir: -1, back: true });
    setPos((p) => p - 1);
  }, []);

  React.useEffect(() => {
    if (n < 2 || autoPlayMs <= 0 || reduce || hovered || dragging) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) next(-1);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [n, autoPlayMs, reduce, hovered, dragging, next]);

  if (n === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("hc-deck mx-auto w-full outline-none", className)}
      tabIndex={-1}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          next(-1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          prev();
        }
      }}
    >
      <div className="hc-deck__stage relative grid">
        {/* Every quote, invisible, in one cell: the deck is always as tall as the longest. */}
        {items.map((item, i) => (
          <div key={i} aria-hidden className="hc-deck__spacer invisible col-start-1 row-start-1 pb-[28px]">
            <div className={cn(surface, `hc-deck__surface--${item.tone || TONES[i % TONES.length]}`)}>
              <Face item={item} interactive={false} />
            </div>
          </div>
        ))}

        <AnimatePresence initial={false} custom={motionState}>
          {Array.from({ length: visible }, (_, d) => {
            const k = pos + d;
            const itemIndex = at(k);
            const item = items[itemIndex];
            const tone = item.tone || TONES[itemIndex % TONES.length];
            return (
              <DeckCard
                key={k}
                item={item}
                tone={tone}
                depth={d}
                tilt={k % 2 === 0 ? 1 : -1}
                reduce={reduce}
                move={motionState}
                onThrow={next}
                onDragState={setDragging}
              />
            );
          }).reverse()}
        </AnimatePresence>
      </div>

      <div className="hc-deck__controls mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous testimonial"
          className="hc-deck__btn grid size-10 place-items-center rounded-[8px] text-foreground transition-[background-color,scale] duration-150 outline-none"
        >
          <ChevronLeft className="size-4" strokeWidth={2} />
        </button>
        <p className="hc-deck__counter min-w-[56px] text-center text-[13.5px] text-muted-foreground tabular-nums" aria-live="polite">
          <span className="text-foreground">{current + 1}</span> / {n}
        </p>
        <button
          type="button"
          onClick={() => next(-1)}
          aria-label="Next testimonial"
          className="hc-deck__btn grid size-10 place-items-center rounded-[8px] text-foreground transition-[background-color,scale] duration-150 outline-none"
        >
          <ChevronRight className="size-4" strokeWidth={2} />
        </button>
      </div>
    </section>
  );
}

export default TestimonialDeck;
