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
        // Lights on: the windows glow, then hold on the finished house before lifting the screen.
        if (drawingRef.current) drawingRef.current.dataset.done = "true";
        timer = window.setTimeout(() => {
          played = true;
          html.dataset.loaded = "true";
          html.style.overflow = "";
          setLeaving(true);
        }, 1300);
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

  // Each line draws in during its own slice of the count, so the house is built in order:
  // ground, walls, floors, glazing. Tones and shadow settle in near the end.
  const seg = (a: number, b: number) => `clamp(0, (var(--p, 0) - ${a}) / ${b - a}, 1)`;
  const draw = (a: number, b: number) =>
    ({
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 0.7,
      strokeLinecap: "square",
      strokeDasharray: 1,
      strokeDashoffset: `calc(1 - ${seg(a, b)})`,
    }) as const;
  const tone = (a: number, b: number, color: string) => ({ fill: color, opacity: seg(a, b) });

  return (
    <div
      aria-hidden="true"
      data-preloader
      onTransitionEnd={(e) => leaving && e.target === e.currentTarget && setShow(false)}
      className={`fixed inset-0 z-[100] bg-sand text-ink transition-transform duration-[900ms] ease-[cubic-bezier(0.7,0,0.2,1)] ${
        leaving ? "-translate-y-full" : ""
      }`}
    >
      {/* If JavaScript is off: no loading screen, and the hero shows without its entrance */}
      <noscript>
        <style>{`[data-preloader]{display:none}.hero-reveal{opacity:1!important;transform:none!important;filter:none!important}`}</style>
      </noscript>

      {/* Lights on: the windows warm up and glow once the count reaches 100 */}
      <style>{`
        [data-house] .lit{opacity:0;transition:opacity 1s ease}
        [data-house][data-done] .lit{opacity:1}
      `}</style>

      <p
        className={`${serif.className} absolute left-5 top-4 leading-none tracking-[-0.03em] text-[clamp(96px,22vw,320px)] md:left-10 md:top-6`}
      >
        <span ref={countRef} className="tabular-nums">0</span>
        <span className="align-top text-[0.45em]">%</span>
      </p>

      {/* Modern villa at dusk, drawn like an architect's elevation */}
      <svg
        ref={drawingRef}
        data-house
        viewBox="0 0 320 160"
        className="absolute bottom-10 right-5 w-[88vw] max-w-[420px] overflow-visible md:bottom-14 md:right-12 md:w-[46vw] md:max-w-[640px]"
      >
        <defs>
          <linearGradient id="pl-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F7DDAE" />
            <stop offset="1" stopColor="#E3AE62" />
          </linearGradient>
          <radialGradient id="pl-spill">
            <stop offset="0" stopColor="#E9B66C" stopOpacity="0.45" />
            <stop offset="1" stopColor="#E9B66C" stopOpacity="0" />
          </radialGradient>
          <filter id="pl-blur" x="-30%" y="-80%" width="160%" height="260%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        {/* Tones: stone walls and the shadow under the cantilever */}
        <rect x="30" y="96" width="170" height="54" style={tone(0.78, 0.95, "#DCD2C1")} />
        <rect x="70" y="50" width="220" height="46" style={tone(0.8, 0.96, "#E4DCCD")} />
        <rect x="30" y="96" width="170" height="9" style={tone(0.84, 0.98, "#B8AB96")} />
        <rect x="200" y="96" width="90" height="5" style={tone(0.84, 0.98, "#B8AB96")} />

        {/* Glass before the lights come on */}
        <g style={tone(0.7, 0.85, "#EFE8DC")}>
          <rect x="44" y="110" width="96" height="32" />
          <rect x="156" y="112" width="24" height="38" />
          <rect x="90" y="62" width="180" height="22" />
        </g>

        {/* Lights on */}
        <g className="lit">
          <ellipse cx="110" cy="152" rx="90" ry="6" fill="url(#pl-spill)" />
          <g filter="url(#pl-blur)" fill="#F0C27E" opacity="0.55">
            <rect x="44" y="110" width="96" height="32" />
            <rect x="90" y="62" width="180" height="22" />
          </g>
          <g fill="url(#pl-glass)">
            <rect x="44" y="110" width="96" height="32" />
            <rect x="156" y="112" width="24" height="38" />
            <rect x="90" y="62" width="180" height="22" />
          </g>
        </g>

        {/* Lines, in building order */}
        <path pathLength={1} style={draw(0, 0.15)} d="M0 150 H320" />
        <path pathLength={1} style={draw(0.12, 0.34)} d="M30 150 V96 H200 V150" />
        <path pathLength={1} style={draw(0.3, 0.44)} d="M22 96 H298" />
        <path pathLength={1} style={draw(0.38, 0.58)} d="M70 96 V50 H290 V96" />
        <path pathLength={1} style={draw(0.5, 0.62)} d="M62 50 H298" />
        <path pathLength={1} style={draw(0.55, 0.65)} d="M276 96 V150" />
        <rect pathLength={1} style={draw(0.6, 0.76)} x="90" y="62" width="180" height="22" />
        <rect pathLength={1} style={draw(0.64, 0.8)} x="44" y="110" width="96" height="32" />
        <path pathLength={1} style={draw(0.68, 0.8)} d="M156 150 V112 H180 V150" />
        {/* Window frames */}
        <path pathLength={1} style={draw(0.76, 0.86)} d="M135 62 V84 M180 62 V84 M225 62 V84" />
        <path pathLength={1} style={draw(0.78, 0.88)} d="M76 110 V142 M108 110 V142" />
      </svg>
    </div>
  );
}