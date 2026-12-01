"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Hand, X, LocateFixed, ZoomIn, Maximize, Crosshair } from "lucide-react";
import { mono, serif } from "@/app/fonts";
import type { ViewMode } from "./Structure3D";

/** Gold — small accents only (scale bar, hover). */
const GOLD = "#C6A36A";

/** How far the model turns while you walk in (radians). π/2 = a quarter turn. */
const SCROLL_TURN = Math.PI / 2;

/** Size of the viewer at the far end of the room, before you walk in (0.26 = 26%). */
const START_SCALE = 0.26;
/** Height of the far wall's centre at the start, as a share of the screen (0.38 = a bit above middle). */
const START_Y = 0.38;

/** Share of the pinned scroll spent walking in; the rest holds the full view before the page moves on. */
const WALK_END = 0.8;

/** Floor grid: lines running away from you, and lines across. */
const FLOOR_LINES = 10;
const FLOOR_ROWS = 7;

/** Visible keyboard focus on the dark section. */
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const Structure3D = dynamic(() => import("./Structure3D"), {
  ssr: false,
  loading: () => <Loading />,
});

function Loading() {
  return <div className="flex h-full items-center justify-center text-sm text-sand/60">Loading model…</div>;
}

/** Section 3: walk into the 3D view.
 *  The section pins on a black screen with a line-drawn room. The 3D viewer starts small at the far
 *  end (like a back wall) and comes toward you as you scroll, until it fills the screen; the title
 *  fades out and the drawing details and controls fade in. The model turns slowly as you walk.
 *  Click (or tap) to take control: drag, zoom, full screen.
 *  Reduced motion: no pinning or walk — a normal title + viewer layout. */
export default function StructureSection() {
  const [mode, setMode] = useState<ViewMode>("render");
  const [isTouch, setIsTouch] = useState(false);
  const [active, setActive] = useState(false);
  const [near, setNear] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<SVGSVGElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    setIsTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Only download the 3D engine when the section is close to the screen
  useEffect(() => {
    if (!sectionRef.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px" }
    );
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, []);

  // Re-lock when scrolled away
  useEffect(() => {
    if (!boxRef.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setActive(false);
    });
    io.observe(boxRef.current);
    return () => io.disconnect();
  }, []);

  // Scroll: sand → black fade, the walk into the room, and the model turning.
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let lastAngle: number | null = null;

    const update = () => {
      raf = 0;
      const section = sectionRef.current;
      const stage = stageRef.current;
      const box = boxRef.current;
      const head = headRef.current;
      const room = roomRef.current;
      const details = detailsRef.current;
      if (!section || !stage || !box || !head || !room || !details) return;

      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;

      // Sand from the Projects section above fades out as this section reaches the top.
      if (shadeRef.current) shadeRef.current.style.opacity = String(clamp01(rect.top / vh));

      if (still.matches) {
        box.style.transform = "";
        head.style.opacity = "";
        head.style.transform = "";
        details.style.opacity = "";
        return;
      }

      // 0 → 1 while the section is pinned.
      const p = clamp01(-rect.top / Math.max(1, rect.height - vh));
      const walk = easeInOut(clamp01(p / WALK_END));

      // Viewer comes from the back of the room toward you. This is a GPU zoom (no re-layout), and the
      // 3D canvas measures its unzoomed size (see Structure3D), so it stays sharp and never lags.
      const scale = lerp(START_SCALE, 1, walk);
      const fullCy = box.offsetTop + box.offsetHeight / 2; // centre at full size
      const ty = lerp(stage.clientHeight * START_Y - fullCy, 0, walk);
      box.style.transform = `translate3d(0, ${ty}px, 0) scale(${scale})`;
      // Title fades and drifts as you walk past it; details and controls appear on arrival.
      head.style.opacity = String(1 - clamp01(walk / 0.5));
      head.style.transform = `translate3d(${-walk * 60}px, 0, 0)`;
      details.style.opacity = String(clamp01((walk - 0.75) / 0.25));
      details.style.pointerEvents = walk > 0.9 ? "" : "none";

      // Room lines: from the viewer's corners (the far wall) out to the screen corners, plus a floor grid.
      const s = stage.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const W = s.width;
      const H = s.height;
      const L = b.left - s.left;
      const T = b.top - s.top;
      const R = b.right - s.left;
      const B = b.bottom - s.top;
      room.setAttribute("viewBox", `0 0 ${W} ${H}`);
      let d = `M${L} ${T}L0 0M${R} ${T}L${W} 0M${L} ${B}L0 ${H}M${R} ${B}L${W} ${H}`;
      // Lines along the floor, running from the far wall to the bottom edge
      for (let i = 1; i < FLOOR_LINES; i++) {
        const f = i / FLOOR_LINES;
        d += `M${lerp(L, R, f)} ${B}L${lerp(0, W, f)} ${H}`;
      }
      // Lines across the floor, closer together toward the far wall
      for (let j = 1; j < FLOOR_ROWS; j++) {
        const f = Math.pow(j / FLOOR_ROWS, 2);
        const y = lerp(B, H, f);
        d += `M${lerp(L, 0, f)} ${y}L${lerp(R, W, f)} ${y}`;
      }
      room.firstElementChild?.setAttribute("d", d);
      room.style.opacity = String(1 - clamp01((walk - 0.85) / 0.15));

      // The model turns a little as you walk (only while locked).
      const angle = (p - 0.5) * SCROLL_TURN;
      const c = controlsRef.current;
      if (activeRef.current || !c?.object || !c?.target) {
        lastAngle = angle;
        return;
      }
      if (lastAngle === null) lastAngle = angle;
      const delta = angle - lastAngle;
      lastAngle = angle;
      if (!delta) return;
      const pos = c.object.position;
      const x = pos.x - c.target.x;
      const z = pos.z - c.target.z;
      const cos = Math.cos(delta);
      const sin = Math.sin(delta);
      pos.x = c.target.x + x * cos + z * sin;
      pos.z = c.target.z - x * sin + z * cos;
      c.update();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Control bar actions
  const recenter = () => {
    setActive(true);
    controlsRef.current?.reset();
  };
  const zoomIn = () => {
    setActive(true);
    const c = controlsRef.current;
    if (!c) return;
    const offset = c.object.position.clone().sub(c.target);
    if (offset.length() > 10) {
      offset.multiplyScalar(0.8);
      c.object.position.copy(c.target).add(offset);
      c.update();
    }
  };
  const fullscreen = () => {
    setActive(true);
    const el = boxRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  const action = isTouch ? "Tap" : "Click";

  return (
    <section
      ref={sectionRef}
      id="structure"
      aria-label="Walk around it in 3D"
      className="relative bg-ink text-sand h-[var(--walk-h)] motion-reduce:h-auto"
      style={{ "--walk-h": "280svh" } as CSSProperties}
    >
      {/* Pinned stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[100svh] overflow-hidden
                   motion-reduce:static motion-reduce:h-auto motion-reduce:overflow-visible motion-reduce:px-5 motion-reduce:py-20 md:motion-reduce:px-10 md:motion-reduce:py-32"
      >
        {/* Line-drawn room (redrawn on scroll) */}
        <svg ref={roomRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full text-sand/25 motion-reduce:hidden">
          <path fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Title — bottom left at the start, fades as you walk in */}
        <div
          ref={headRef}
          className="pointer-events-none absolute bottom-[10%] left-5 z-20 max-w-md md:left-10
                     motion-reduce:static motion-reduce:mb-8 md:motion-reduce:mb-10"
        >
          <h2 className={`${serif.className} text-[44px] font-normal leading-none tracking-[-0.02em] md:text-[clamp(56px,5vw,88px)]`}>
            Walk around it in 3D
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-sand/65 md:text-lg">
            Experience our designs from every angle with an interactive 3D view.
          </p>
          <p className="mt-6 text-sm text-sand/50 motion-reduce:hidden">Scroll to walk in</p>
        </div>

        {/* 3D viewer — its full size is the room's near end; it starts small at the far end */}
        <div
          ref={boxRef}
          className="absolute inset-x-5 bottom-6 top-24 z-10 overflow-hidden rounded-[20px] border border-sand/25 bg-[#121110] shadow-[0_0_60px_rgba(236,228,214,0.08)] will-change-transform
                     md:inset-x-10 md:bottom-10 md:top-28
                     motion-reduce:relative motion-reduce:inset-auto motion-reduce:h-[66vh] motion-reduce:min-h-[420px] md:motion-reduce:inset-auto
                     [&:fullscreen]:rounded-none [&:fullscreen]:bg-ink"
          style={{ transform: `scale(${START_SCALE})` }}
          data-lenis-prevent={active ? true : undefined}
        >
          {near ? <Structure3D mode={mode} interactive={active} controlsRef={controlsRef} /> : <Loading />}

          {/* Everything below appears once you've walked in */}
          <div ref={detailsRef} className="absolute inset-0" style={{ opacity: 0 }}>
            {/* Drawing annotations — architect's sheet details, in sand on black */}
            <div
              aria-hidden="true"
              className={`${mono.className} pointer-events-none absolute inset-0 text-[10px] tracking-[0.12em] text-sand/70 sm:text-[11px]`}
            >
              {/* Coordinates */}
              <div className="absolute left-5 top-5 flex items-center gap-3 md:left-7 md:top-7">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-sand/25 bg-white/5">
                  <Crosshair className="h-4 w-4" strokeWidth={1.25} />
                </span>
                <span className="hidden sm:inline">X 00.00&nbsp;&nbsp;Y 00.00&nbsp;&nbsp;Z +6.40</span>
              </div>

              {/* North arrow */}
              <svg viewBox="0 0 40 52" className="absolute right-5 top-5 h-12 w-10 text-sand/80 md:right-7 md:top-7">
                <text x="20" y="9" textAnchor="middle" fontSize="9" fill="currentColor">
                  N
                </text>
                <circle cx="20" cy="31" r="15" fill="rgba(255,255,255,0.04)" stroke="currentColor" strokeWidth="0.75" />
                <path d="M20 16 L26 37 L20 32 L14 37 Z" fill="currentColor" />
              </svg>

              {/* Scale bar */}
              <div className="absolute bottom-6 left-5 hidden sm:block md:left-7">
                <div className="flex h-2 w-44 overflow-hidden rounded-[2px] border border-sand/30">
                  <span className="w-1/4" style={{ background: GOLD }} />
                  <span className="w-1/4 bg-sand/40" />
                  <span className="w-1/4 bg-sand/20" />
                  <span className="w-1/4 bg-sand/5" />
                </div>
                <div className="mt-1.5 flex w-44 justify-between">
                  <span>0</span>
                  <span>2.5</span>
                  <span>5 M</span>
                </div>
              </div>

              {/* Title block */}
              <div className="absolute bottom-6 right-5 hidden border border-sand/25 bg-ink/60 backdrop-blur-sm md:right-7 md:block">
                <div className="border-b border-sand/20 px-3 py-2">STOARC — STRUCTURE</div>
                <div className="grid grid-cols-3 divide-x divide-sand/20">
                  <span className="px-3 py-1.5">DWG S-01</span>
                  <span className="px-3 py-1.5">1:100</span>
                  <span className="px-3 py-1.5">REV A</span>
                </div>
              </div>
            </div>

            {/* Lock overlay: one click / tap to take control. Scrolling still works over it. */}
            {!active && (
              <button
                type="button"
                onClick={() => setActive(true)}
                aria-label={`${action} to explore the 3D model`}
                className={`group absolute inset-0 flex cursor-pointer items-center justify-center ${FOCUS}`}
                style={{ touchAction: "pan-y" }}
              >
                <span className="flex items-center gap-3 rounded-full border border-sand/25 bg-ink/70 px-6 py-3 text-sm text-sand backdrop-blur-md transition group-hover:border-sand/60">
                  <Hand className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  {action} to explore
                </span>
              </button>
            )}

            {/* Blueprint / Render switch — top centre of the viewer */}
            <div
              className="absolute left-1/2 top-5 flex -translate-x-1/2 rounded-full border border-sand/25 bg-ink/70 p-1 text-sm backdrop-blur-md md:top-7"
              role="group"
              aria-label="View mode"
            >
              {(["blueprint", "render"] as ViewMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`min-h-10 rounded-full px-4 capitalize transition md:px-6 ${FOCUS} ${
                    mode === m ? "bg-sand text-ink" : "text-sand/70 hover:text-sand"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Exit (when unlocked) */}
            {active && (
              <button
                type="button"
                onClick={() => setActive(false)}
                className={`absolute left-5 top-16 flex min-h-10 items-center gap-2 rounded-full border border-sand/25 bg-ink/70 px-4 text-sm text-sand backdrop-blur-sm md:left-7 md:top-20 ${FOCUS}`}
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Exit
              </button>
            )}

            {/* Bottom control bar */}
            <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center rounded-full border border-sand/20 bg-ink/70 px-2 backdrop-blur-md">
              {[
                { label: "Recenter view", Icon: LocateFixed, onClick: recenter },
                { label: "Zoom in", Icon: ZoomIn, onClick: zoomIn },
                { label: "Full screen", Icon: Maximize, onClick: fullscreen },
              ].map(({ label, Icon, onClick }, i) => (
                <span key={label} className="flex items-center">
                  {i > 0 && <span className="h-5 w-px bg-sand/20" aria-hidden="true" />}
                  <button
                    type="button"
                    onClick={onClick}
                    aria-label={label}
                    title={label}
                    className={`flex h-11 w-12 items-center justify-center rounded-full text-sand transition hover:text-[#C6A36A] ${FOCUS}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sand from the Projects section above fading into black as this section arrives */}
      <div ref={shadeRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 bg-sand" style={{ opacity: 0 }} />
    </section>
  );
}