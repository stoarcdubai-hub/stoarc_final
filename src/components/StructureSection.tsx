"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, LocateFixed, Maximize, X, ZoomIn, ZoomOut } from "lucide-react";
import type { ViewControls, ViewMode } from "./Structure3D";

/** Visible keyboard focus on the dark section. */
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand";

const Structure3D = dynamic(() => import("./Structure3D"), { ssr: false, loading: () => <Loading /> });

function Loading() {
  return <p className="grid h-full place-items-center text-sm text-sand">Loading 3D model…</p>;
}

/** Slower computers, phones and tablets get the lighter model. */
const needsLite = () => {
  const { deviceMemory = 8, hardwareConcurrency = 8 } = navigator as Navigator & { deviceMemory?: number };
  return (
    deviceMemory <= 4 || hardwareConcurrency <= 4 || window.matchMedia("(hover: none), (max-width: 1023px)").matches
  );
};

/** Section 3: the 3D view.
 *  Nothing 3D is loaded until the visitor presses "Enter 3D view", and Exit removes it again.
 *  Scrolls like any other section: nothing is pinned, and the 3D never catches the page scroll.
 *  Mouse: drag to turn. Touch: swipe sideways to turn, up or down to scroll the page.
 *  Keyboard: left and right arrows turn the model. */
export default function StructureSection() {
  const [mode, setMode] = useState<ViewMode>("render");
  const [entered, setEntered] = useState(false);
  const [lite, setLite] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const enterRef = useRef<HTMLButtonElement>(null);
  const controlsRef = useRef<ViewControls>(null);

  const enter = () => {
    setLite(needsLite());
    setCanFullscreen(document.fullscreenEnabled === true); // not available on iPhone
    setMode("render");
    setEntered(true);
    requestAnimationFrame(() => frameRef.current?.focus({ preventScroll: true }));
  };
  const exit = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    setEntered(false);
    requestAnimationFrame(() => enterRef.current?.focus({ preventScroll: true }));
  };

  const zoom = (factor: number) => {
    const c = controlsRef.current;
    if (!c) return;
    c.object.position.sub(c.target).multiplyScalar(factor).add(c.target);
    c.update();
  };
  const turn = (e: KeyboardEvent) => {
    const c = controlsRef.current;
    if (!c || e.target !== e.currentTarget || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    c.setAzimuthalAngle(c.getAzimuthalAngle() + (e.key === "ArrowLeft" ? -0.2 : 0.2));
    c.update();
  };
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else frameRef.current?.requestFullscreen?.();
  };

  const tools = [
    { label: "Zoom out", Icon: ZoomOut, onClick: () => zoom(1.25) },
    { label: "Zoom in", Icon: ZoomIn, onClick: () => zoom(0.8) },
    { label: "Reset view", Icon: LocateFixed, onClick: () => controlsRef.current?.reset() },
    ...(canFullscreen ? [{ label: "Full screen", Icon: Maximize, onClick: fullscreen }] : []),
  ];

  // The front: a still picture of the model. No 3D is loaded here.
  if (!entered) {
    return (
      <section
        id="structure"
        className="relative overflow-hidden bg-[radial-gradient(ellipse_75%_80%_at_60%_52%,#643831_0%,#4c2a24_42%,#351b17_74%,#271210_100%)] text-sand lg:h-[clamp(600px,100svh,900px)]"
      >
        {/* Two thin curves, like compass lines on a plan */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full text-sand/20">
          <circle cx="0" cy="88%" r="240" fill="none" stroke="currentColor" />
          <circle cx="100%" cy="26%" r="300" fill="none" stroke="currentColor" />
        </svg>

        <div className="relative mx-auto h-full max-w-[1440px] px-6 pb-10 pt-24 md:px-10 lg:pb-0">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-start lg:justify-between lg:gap-12">
            <h2 className="font-display text-[52px] leading-none tracking-[-0.02em] md:text-[clamp(64px,6.2vw,92px)]">
              Walk around it <br />
              in <span className="text-gold">3D</span>
            </h2>
            <p className="mt-5 max-w-[30ch] border-l border-sand/40 pl-5 text-base leading-relaxed text-sand/90 md:text-lg lg:mt-3">
              Step inside to turn the building and see it from every side.
            </p>
          </div>
          <button
            ref={enterRef}
            type="button"
            onClick={enter}
            className={`relative z-10 mt-7 flex min-h-12 cursor-pointer items-center gap-3 whitespace-nowrap rounded-full bg-gold px-7 text-base font-medium text-ink transition-colors hover:bg-sand ${FOCUS}`}
          >
            Enter 3D view
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>

          {/* Phones: larger than the screen, centred on the building. Desktop: the whole site. */}
          <Image
            src="/images/structure-front.webp"
            alt="Model of a building with a fan-shaped roof, set among trees, palms and parked cars"
            width={2200}
            height={1047}
            sizes="(min-width: 1024px) 90vw, 175vw"
            className="pointer-events-none relative left-1/2 mt-8 h-auto w-[175vw] max-w-none -translate-x-[46%] md:w-[125vw] lg:absolute lg:-bottom-4 lg:left-auto lg:right-6 lg:mt-0 lg:w-[min(88%,calc((100svh-170px)*2.1))] lg:translate-x-0"
          />
        </div>
      </section>
    );
  }

  return (
    <section id="structure" className="bg-ink text-sand">
      <div className="mx-auto max-w-[1440px] px-6 py-20 md:px-10 md:py-24">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2 className="font-display text-[40px] leading-[1.05] tracking-[-0.02em] md:text-6xl">
            Walk around it in 3D
          </h2>
          <p className="max-w-[44ch] text-base leading-relaxed text-sand/85 md:text-lg">
            Step inside to turn the building and see it from every side.
          </p>
        </div>

        {/* touch-action: up/down swipes always scroll the page, sideways swipes turn the model */}
        <div
          ref={frameRef}
          role="group"
          aria-label="3D model. Use the left and right arrow keys to turn it."
          tabIndex={0}
          onKeyDown={turn}
          className={`relative mt-8 aspect-[4/5] max-h-[70svh] w-full overflow-hidden md:mt-10 rounded-[20px] border border-sand/25 bg-ink [&_*]:[touch-action:pan-y]! lg:aspect-auto lg:h-[clamp(420px,68svh,760px)] lg:max-h-none [&:fullscreen]:h-full [&:fullscreen]:max-h-none [&:fullscreen]:rounded-none ${FOCUS}`}
        >
          <Structure3D mode={mode} lite={lite} controlsRef={controlsRef} />
          <div
            role="group"
            aria-label="View mode"
            className="absolute left-4 top-4 flex rounded-full border border-sand/25 bg-ink p-1 text-sm md:left-6 md:top-6"
          >
            {(["render", "blueprint"] as ViewMode[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-10 cursor-pointer rounded-full px-4 capitalize transition-colors md:px-5 ${FOCUS} ${
                  mode === m ? "bg-sand text-ink" : "text-sand hover:text-gold"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="absolute bottom-4 right-4 flex rounded-full border border-sand/25 bg-ink px-1 md:bottom-6 md:right-6">
            {tools.map(({ label, Icon, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                aria-label={label}
                title={label}
                className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:text-gold ${FOCUS}`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exit}
            className={`absolute right-4 top-4 flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-sand/25 bg-ink px-4 text-sm transition-colors hover:text-gold md:right-6 md:top-6 ${FOCUS}`}
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Exit
          </button>
        </div>
      </div>
    </section>
  );
}
