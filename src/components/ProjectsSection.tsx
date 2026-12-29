"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { featuredProjects } from "@/content/projects";
import { serif } from "@/app/fonts";

/** Visible keyboard focus. */
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** "Dubai, UAE, 2025, 12,000 m²" — skips empty or "—" values. */
const metaLine = (values: (string | number | undefined)[]) =>
  values
    .map((v) => (v === undefined ? "" : String(v).trim()))
    .filter((v) => v && v !== "—" && v !== "-")
    .join(", ");

/**
 * Section 2: Selected work.
 * Desktop: the section pins; scrolling down slides the row of projects sideways, with the next
 * project peeking in from the right, then the page continues.
 * Phone, and anyone with reduced motion: a normal sideways swipe row that snaps to each project.
 * The black of the About section above fades into sand as this section comes up.
 * Uses svh so it fits the visible area on iPhone Safari.
 */
export default function ProjectsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const count = featuredProjects.length;

  /** True when the pinned sideways scroll is running (desktop, motion allowed). */
  const pinned = () =>
    window.matchMedia("(min-width: 768px)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const section = sectionRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!section || !viewport || !track) return;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;

      // Black → sand: dark while the section's top is low on the screen, clear once it reaches the top.
      if (shadeRef.current) shadeRef.current.style.opacity = String(clamp01(rect.top / vh));

      let progress: number;
      if (pinned()) {
        // Pinned: page scroll drives the row sideways.
        progress = clamp01(-rect.top / (rect.height - vh));
        const distance = track.scrollWidth - viewport.clientWidth;
        track.style.transform = `translate3d(${-progress * Math.max(0, distance)}px, 0, 0)`;
      } else {
        // Swipe row: its own sideways scroll position.
        track.style.transform = "";
        const distance = track.scrollWidth - track.clientWidth;
        progress = distance > 0 ? clamp01(track.scrollLeft / distance) : 0;
      }

      if (barRef.current) barRef.current.style.transform = `scaleX(${(progress * (count - 1) + 1) / count})`;
      setActive(Math.round(progress * (count - 1)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const track = trackRef.current;
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    track?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      track?.removeEventListener("scroll", onScroll);
    };
  }, [count]);

  /** Bring project i into view (scrolls the page when pinned, the row otherwise). */
  const goTo = useCallback(
    (i: number, smooth = true) => {
      const section = sectionRef.current;
      const card = cardRefs.current[i];
      if (!section || !card) return;
      const behavior = smooth ? "smooth" : "auto";
      if (pinned()) {
        const scrollable = section.offsetHeight - window.innerHeight;
        window.scrollTo({ top: section.offsetTop + (scrollable * i) / Math.max(1, count - 1), behavior });
      } else {
        card.scrollIntoView({ behavior, inline: "start", block: "nearest" });
      }
    },
    [count],
  );

  // Left / right arrow keys move between projects when a project is focused.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = Math.min(count - 1, Math.max(0, active + (e.key === "ArrowRight" ? 1 : -1)));
    if (next === active) return;
    e.preventDefault();
    cardRefs.current[next]?.focus({ preventScroll: true });
    goTo(next);
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative bg-sand md:h-[var(--pin-h)] md:motion-reduce:h-auto"
      style={{ "--pin-h": `${count * 100}svh` } as CSSProperties}
      aria-label="Selected work"
      onKeyDown={onKeyDown}
    >
      <div className="flex flex-col overflow-hidden py-20 md:sticky md:top-0 md:h-[100svh] md:py-0 md:motion-reduce:static md:motion-reduce:h-auto md:motion-reduce:py-20">
        {/* Header: title left, position + progress right */}
        <div className="mx-auto flex w-full max-w-[1440px] items-end justify-between gap-6 px-6 pb-6 md:px-10 md:pt-28 md:pb-8">
          <h2 className={`${serif.className} text-[44px] font-normal leading-none tracking-[-0.02em] md:text-[clamp(56px,6vw,96px)]`}>
            Selected work
          </h2>
          <div className="flex shrink-0 items-center gap-4 pb-2 text-sm text-maroon/70" aria-live="polite">
            <span className="tabular-nums">
              {active + 1} / {count}
            </span>
            <div className="hidden h-px w-32 bg-line md:block" aria-hidden="true">
              <div ref={barRef} className="h-px w-full origin-left bg-ink" style={{ transform: `scaleX(${1 / count})` }} />
            </div>
          </div>
        </div>

        {/* Row of projects */}
        <div ref={viewportRef} className="relative min-h-0 flex-1">
          <div
            ref={trackRef}
            className="flex h-full snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-2 [scrollbar-width:none]
                       md:w-max md:snap-none md:gap-[4vw] md:overflow-visible md:px-10 md:pb-12 md:will-change-transform
                       md:motion-reduce:w-auto md:motion-reduce:snap-x md:motion-reduce:overflow-x-auto md:motion-reduce:scroll-px-10"
          >
            {featuredProjects.map((p, i) => {
              const isActive = active === i;
              return (
                <Link
                  key={p.slug}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  href={`/projects/${p.slug}`}
                  onFocus={(e) => {
                    // Keyboard focus only (a mouse click shouldn't scroll the page before opening the project)
                    if (i !== active && e.currentTarget.matches(":focus-visible")) goTo(i);
                  }}
                  className={`group flex w-[82vw] shrink-0 snap-start flex-col rounded-lg transition-opacity duration-500 md:h-full md:w-[min(58vw,960px)] ${FOCUS} ${
                    isActive ? "opacity-100" : "md:opacity-45"
                  }`}
                >
                  {/* Photo — phone 4:5; desktop fills the free height */}
                  <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-line md:aspect-auto md:min-h-0 md:flex-1">
                    <Image
                      src={p.cover}
                      alt={`${p.name}, ${p.type} project in ${p.location}`}
                      fill
                      sizes="(min-width: 768px) 58vw, 82vw"
                      className="object-cover transition duration-700 group-hover:scale-[1.02] motion-reduce:transition-none"
                      priority={i === 0}
                    />
                    {/* Only play a video if this project has one and it's the one in view */}
                    {isActive && p.video && (
                      <video
                        className="absolute inset-0 h-full w-full object-cover"
                        src={p.video}
                        autoPlay
                        muted
                        loop
                        playsInline
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {/* Details */}
                  <div className="mt-4 md:mt-6 md:grid md:grid-cols-[1fr_minmax(0,22rem)] md:items-start md:gap-10">
                    <h3
                      className={`${serif.className} text-[32px] font-normal leading-[0.95] tracking-[-0.01em] md:text-[clamp(36px,3.2vw,56px)]`}
                    >
                      {p.name}
                    </h3>
                    <div className="mt-2 md:mt-1">
                      <p className="text-sm text-maroon/70">{metaLine([p.type, p.location, p.year, p.area])}</p>
                      <p className="mt-2 hidden text-sm leading-relaxed text-ink/75 md:line-clamp-3">{p.summary}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Black from the About section fading into sand as this section arrives */}
      <div ref={shadeRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-ink" style={{ opacity: 0 }} />
    </section>
  );
}