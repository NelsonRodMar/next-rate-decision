"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

const SPEED = 30; // px per second
const NUDGE_MS = 400; // arrow moves glide to the next item in this time

type Motion = {
  offset: number; // px the track has moved, within one copy's width
  paused: boolean;
  nudge: { from: number; to: number; start: number | null } | null; // start: set on the next frame
};

// A never-ending row that slides continuously: the items are rendered twice and the
// track wraps by one copy's width, so the loop has no seam. Arrows glide one item
// back or forward; hovering or focusing pauses it, and on touch screens a swipe drags
// it. Reduced-motion visitors get a still row they scroll themselves.
export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const firstCopy = useRef<HTMLUListElement>(null);
  const loopCopy = useRef<HTMLUListElement>(null);
  const motion = useRef<Motion>({ offset: 0, paused: false, nudge: null });
  const drag = useRef<{ x: number; offset: number; moved: boolean } | null>(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAnimated(!calm.matches);
    update();
    calm.addEventListener("change", update);
    return () => calm.removeEventListener("change", update);
  }, []);

  // The loop copy stays clickable but out of the Tab order (it is aria-hidden).
  useEffect(() => {
    loopCopy.current
      ?.querySelectorAll<HTMLElement>("a, button")
      .forEach((el) => (el.tabIndex = -1));
  }, [animated, children]);

  useEffect(() => {
    const el = track.current;
    if (!animated || !el) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const m = motion.current;
      const width = firstCopy.current?.offsetWidth ?? 0;
      if (width) {
        if (m.nudge) {
          m.nudge.start ??= now;
          const t = Math.min(1, (now - m.nudge.start) / NUDGE_MS);
          m.offset = m.nudge.from + (m.nudge.to - m.nudge.from) * (1 - (1 - t) ** 3);
          if (t === 1) m.nudge = null;
        } else if (!m.paused) {
          m.offset += (SPEED * (now - last)) / 1000;
        }
        m.offset = ((m.offset % width) + width) % width;
        el.style.transform = `translateX(${-m.offset}px)`;
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.style.transform = "";
    };
  }, [animated]);

  const move = (direction: 1 | -1) => {
    const list = firstCopy.current;
    if (!list) return;
    if (!animated) {
      const item = list.firstElementChild as HTMLElement | null;
      viewport.current?.scrollBy({ left: direction * (item?.offsetWidth ?? 200), behavior: "smooth" });
      return;
    }
    // Glide so the next (or previous) item lines up with the left edge.
    const m = motion.current;
    const width = list.offsetWidth;
    const starts = [...list.children].map((li) => (li as HTMLElement).offsetLeft);
    const to =
      direction === 1
        ? (starts.find((x) => x > m.offset + 1) ?? width)
        : (starts.findLast((x) => x < m.offset - 1) ?? starts[starts.length - 1] - width);
    m.nudge = { from: m.offset, to, start: null };
  };

  // Touch swipes drag the sliding track; it resumes once the finger lifts.
  const startDrag = (e: PointerEvent) => {
    if (!animated || e.pointerType === "mouse") return;
    drag.current = { x: e.clientX, offset: motion.current.offset, moved: false };
    motion.current.paused = true;
  };
  const moveDrag = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    motion.current.nudge = null;
    motion.current.offset = d.offset - dx;
  };
  const endDrag = () => {
    if (!drag.current) return;
    motion.current.paused = false;
    // Keep `moved` until the click that may follow, so a swipe doesn't open a link.
    setTimeout(() => (drag.current = null));
  };

  const list = "flex shrink-0 gap-1 pr-1";
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div
        ref={viewport}
        onPointerEnter={(e) => e.pointerType === "mouse" && (motion.current.paused = true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && (motion.current.paused = false)}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onFocus={() => (motion.current.paused = true)}
        onBlur={() => (motion.current.paused = false)}
        className={`min-w-0 flex-1 ${
          animated
            ? "touch-pan-y overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)]"
            : "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        }`}
      >
        <div ref={track} className="flex w-max">
          <ul ref={firstCopy} aria-label={label} className={list}>
            {children}
          </ul>
          {animated && (
            // The seamless-loop copy: clickable, hidden from screen readers and keyboard.
            <ul ref={loopCopy} aria-hidden className={list}>
              {children}
            </ul>
          )}
        </div>
      </div>
      {(
        [
          [-1, "Previous", "m15 18-6-6 6-6"],
          [1, "Next", "m9 18 6-6-6-6"],
        ] as const
      ).map(([direction, name, icon]) => (
        <button
          key={name}
          type="button"
          aria-label={`${name} bank`}
          onClick={() => move(direction)}
          className="hidden h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition hover:bg-black/5 hover:text-foreground sm:grid dark:hover:bg-white/10"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden
          >
            <path d={icon} />
          </svg>
        </button>
      ))}
    </div>
  );
}
