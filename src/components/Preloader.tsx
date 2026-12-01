"use client";

import { useEffect, useRef, useState } from "react";
import { serif } from "@/app/fonts";

/** Only play once per visit: going back to the home page later skips it. */
let played = false;

/** Shortest time the counter runs, even on a fast connection. */
const MIN_MS = 1800;
/** Longest wait for the page to load before finishing anyway. */
const MAX_MS = 4500;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Opening screen on the home page: a big percentage counts to 100 while a house is drawn
 *  line by line and its windows light up. Then the screen lifts away and marks the page as
 *  loaded (<html data-loaded>), which starts the hero entrance. */
export default function Preloader() {
  const [show, setShow] = useState(!played);
  const [leaving, setLeaving] = useState(false);
  const countRef = useRef<HTMLSpanElement>(null);
  const drawingRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Already played, or motion turned off: show the page straight away.
    if (played || reduced) {
      played = true;
      html.dataset.loaded = "true";
      setShow(false);
      return;
    }

    html.style.overflow = "hidden";
    let loaded = document.readyState === "complete";
    const onLoad = () => (loaded = true);
    window.addEventListener("load", onLoad);

    const start = performance.now();
    let raf = 0;
    let timer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      // Count with time, but wait at 90% until the page has loaded (or the max wait is over).
      const cap = loaded || elapsed > MAX_MS ? 1 : 0.9;
      const p = Math.min(cap, easeOut(Math.min(1, elapsed / MIN_MS)));

      if (countRef.current) countRef.current.textContent = String(Math.round(p * 100));
      drawingRef.current?.style.setProperty("--p", String(p));

      if (p >= 1) {
        // Hold on 100 for a moment, then lift the screen and start the hero.
        timer = window.setTimeout(() => {
          played = true;
          html.dataset.loaded = "true";
          html.style.overflow = "";
          setLeaving(true);
        }, 250);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("load", onLoad);
      html.style.overflow = "";
    };
  }, []);

  if (!show) return null;

  // Each line draws in as the count goes up (pathLength=1 → dash offset 1 → 0).
  const line = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.25,
    strokeDasharray: 1,
    strokeDashoffset: "calc(1 - var(--p, 0))",
  } as const;

  return (
    <div
      aria-hidden="true"
      data-preloader
      onTransitionEnd={() => leaving && setShow(false)}
      className={`fixed inset-0 z-[100] bg-sand text-ink transition-transform duration-[900ms] ease-[cubic-bezier(0.7,0,0.2,1)] ${
        leaving ? "-translate-y-full" : ""
      }`}
    >
      {/* If JavaScript is off: no loading screen, and the hero shows without its entrance */}
      <noscript>
        <style>{`[data-preloader]{display:none}.hero-reveal{opacity:1!important;transform:none!important;filter:none!important}`}</style>
      </noscript>

      <p
        className={`${serif.className} absolute left-5 top-4 leading-none tracking-[-0.03em] text-[clamp(96px,22vw,320px)] md:left-10 md:top-6`}
      >
        <span ref={countRef}>0</span>
        <span className="align-top text-[0.45em]">%</span>
      </p>

      {/* Modern house, drawn like an architect's line sketch */}
      <svg
        ref={drawingRef}
        viewBox="0 0 220 180"
        className="absolute bottom-6 right-5 w-[150px] md:bottom-10 md:right-10 md:w-[220px]"
      >
        {/* Ground */}
        <path pathLength={1} style={line} d="M4 168 H216" />
        {/* Lower volume */}
        <path pathLength={1} style={line} d="M24 168 V104 H150 V168" />
        {/* Upper volume, cantilevered */}
        <path pathLength={1} style={line} d="M60 104 V52 H196 V104 H150" />
        {/* Flat roof slab */}
        <path pathLength={1} style={line} d="M52 52 H204" />
        {/* Door */}
        <path pathLength={1} style={line} d="M118 168 V124 H136 V168" />
        {/* Column under the cantilever */}
        <path pathLength={1} style={line} d="M190 104 V168" />
        {/* Windows: drawn first, then they light up near the end */}
        {[
          { x: 36, y: 116, w: 66, h: 40 },
          { x: 74, y: 64, w: 50, h: 28 },
          { x: 134, y: 64, w: 50, h: 28 },
        ].map((r) => (
          <rect
            key={`${r.x}-${r.y}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            pathLength={1}
            style={{
              ...line,
              fill: "#C6A36A",
              fillOpacity: "clamp(0, calc((var(--p, 0) - 0.7) * 2.5), 0.75)",
            }}
          />
        ))}
        {/* Tree */}
        <path pathLength={1} style={line} d="M14 168 V132 M14 140 C2 136 2 116 14 110 C26 116 26 136 14 140" />
      </svg>
    </div>
  );
}