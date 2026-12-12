"use client";

import Image from "next/image";
import Link from "next/link";
import { Inter_Tight } from "next/font/google";
import { useEffect, useRef, useState } from "react";

/** Nordå-style grotesk. Tight tracking on big type, uppercase labels. */
const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

type TabKey = "history" | "mission" | "vision";

const tabs: { key: TabKey; label: string }[] = [
  { key: "history", label: "History" },
  { key: "mission", label: "Mission" },
  { key: "vision", label: "Vision" },
];

const content: Record<TabKey, { paragraphs: string[]; quote?: string }> = {
  history: {
    paragraphs: [
      "With a portfolio spanning luxury residential communities, mixed-use developments, commercial towers and urban masterplans, our work crosses multiple continents and diverse typologies.",
      "From concept through construction administration, we provide comprehensive services tailored to the unique demands of each client, site and cultural context — always placing human experience at the centre of design.",
    ],
  },
  mission: {
    paragraphs: [
      "To deliver transformative architectural and design solutions that enhance the quality of human life. We are committed to creating spaces that are functional, beautiful and enduring — bridging the gap between client vision and built reality.",
      "Our mission is anchored in technical rigour, creative excellence and a deep respect for the cultural and environmental context of every project we undertake.",
      "To be a globally recognised architecture group, creating iconic spaces that inspire people, respect the planet and shape a more sustainable future.",
    ],
    quote: "Designing spaces that inspire the human spirit",
  },
  vision: {
    paragraphs: [
      "To transform ideas into meaningful architecture through creativity, innovation and sustainable thinking — delivering thoughtful, functional and timeless spaces that create lasting value for our clients, communities and the environment.",
    ],
  },
};

const stats = [
  { value: "15+", label: "Years of experience", short: "Years" },
  { value: "200+", label: "Projects delivered", short: "Projects" },
  { value: "12+", label: "Countries", short: "Countries" },
];

/** Share of the pinned scroll spent opening the section out of the pill; the rest is the photo 2 slide. */
const REVEAL_END = 0.6;
/** Visible keyboard focus — monochrome, like the rest of the section. */
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0a]";
/** Small uppercase label style used for tabs, stat labels, caption and link. */
const LABEL = "text-[13px] font-medium uppercase tracking-[0.02em]";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Gentle ease: soft start and end, no sudden jump in the middle. */
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

/** Section 4: About Our Journey — Nordå style.
 *  White page, black ink, one tight grotesk; big numbers under thin rules that count up.
 *  Intro: big "About ( pill ) our journey" title. The pill is a window onto the section.
 *  Scroll: the section pins, opens out of the pill to full screen,
 *  then photo 2 slides up over photo 1, then the page continues.
 *  Phone: heading → photo → caption → tabs → short text + Read more → stats → link.
 *  Desktop: big headline across the top; photo on the left, story, stats and link on the right. */
export default function About({ showMoreLink = true }: { showMoreLink?: boolean }) {
  const [tab, setTab] = useState<TabKey>("history");
  const [expanded, setExpanded] = useState(false);
  const current = content[tab];
  const hasMore = current.paragraphs.length > 1 || !!current.quote;

  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLDivElement>(null);
  const secondRef = useRef<HTMLDivElement>(null);
  const numRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Pinned scroll: while the section is held in place, progress 0 → 1
  // first opens the section out of the pill, then swaps photo 1 for photo 2.
  // The stat numbers count up once the section is fully open.
  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const spacer = spacerRef.current;
    const intro = introRef.current;
    const pill = pillRef.current;
    const reveal = revealRef.current;
    const cover = coverRef.current;
    const first = firstRef.current;
    const second = secondRef.current;
    if (!section || !sticky || !spacer || !intro || !pill || !reveal || !cover || !first || !second) return;

    const desktop = window.matchMedia("(min-width: 768px)");
    // Reduced motion: no capsule opening, photo slide or count-up — everything is simply shown.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let counted = false;
    const countRafs: number[] = [];

    // Numbers are server-rendered at their final value (good without JS); reset to 0 for the count.
    const nums = numRefs.current.filter(Boolean) as HTMLSpanElement[];
    if (!still.matches) nums.forEach((el) => (el.textContent = "0"));

    const countUp = () => {
      nums.forEach((el) => {
        const end = Number(el.dataset.count);
        const t0 = performance.now();
        const step = (now: number) => {
          const p = clamp01((now - t0) / 1600);
          el.textContent = String(Math.round(end * easeOutQuart(p)));
          if (p < 1) countRafs.push(requestAnimationFrame(step));
        };
        countRafs.push(requestAnimationFrame(step));
      });
    };

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      // Phone: pin with the heading at the top.
      // Desktop: pin vertically centred; if taller than the screen, centre it anyway.
      const top = desktop.matches ? Math.min(0, (vh - sticky.offsetHeight) / 2) : 0;
      sticky.style.top = `${top}px`;
      // Keep the intro title on the visible screen even if the pinned box starts above it.
      intro.style.top = `${-top}px`;

      // How far we've scrolled since the section pinned, as 0 → 1.
      // Finishes at 80% so photo 2 holds for a moment before the page moves on.
      const scrolled = top - section.getBoundingClientRect().top;
      const p = clamp01(scrolled / (spacer.offsetHeight * 0.8));
      const open = still.matches ? 1 : easeInOut(clamp01(p / REVEAL_END));
      const slide = still.matches ? (p >= REVEAL_END ? 1 : 0) : clamp01((p - REVEAL_END) / (1 - REVEAL_END));

      // Section window: starts as the pill, grows to the full section.
      const box = reveal.getBoundingClientRect();
      const r = pill.getBoundingClientRect();
      const t = lerp(r.top - box.top, 0, open);
      const right = lerp(box.right - r.right, 0, open);
      const bottom = lerp(box.bottom - r.bottom, 0, open);
      const left = lerp(r.left - box.left, 0, open);
      const radius = lerp(r.height / 2, 0, open);
      reveal.style.clipPath =
        open >= 1 ? "none" : `inset(${t}px ${right}px ${bottom}px ${left}px round ${radius}px)`;

      // The photo is sized to the window itself, so it starts small and fits inside the pill,
      // then grows with it. Near the end it fades away to show the section underneath.
      cover.style.width = `${box.width - left - right}px`;
      cover.style.height = `${box.height - t - bottom}px`;
      cover.style.transform = `translate(${left}px, ${t}px)`;
      cover.style.borderRadius = `${radius}px`;
      cover.style.opacity = String(1 - clamp01((open - 0.6) / 0.35));
      // Intro title fades out as the window opens.
      intro.style.opacity = String(1 - clamp01(open / 0.5));

      // Photo 2 slides up once the section is fully open.
      second.style.clipPath = `inset(${(1 - slide) * 100}% 0 0 0)`;
      first.style.transform = still.matches ? "" : `scale(${1 + slide * 0.06})`;

      // Count the stats up the first time the section is open.
      if (!counted && open >= 0.98) {
        counted = true;
        if (!still.matches) countUp();
      }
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
      countRafs.forEach(cancelAnimationFrame);
    };
  }, []);

  const changeTab = (key: TabKey) => {
    setTab(key);
    setExpanded(false);
  };

  return (
    <section ref={sectionRef} id="about" className={`${sans.className} relative bg-white text-[#0a0a0a]`}>
      {/* Pinned box */}
      <div ref={stickyRef} className="sticky top-0">
        {/* Intro title — sits behind the section; the pill is where the section shows through */}
        <div
          ref={introRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 flex h-screen items-center px-6 md:px-10"
        >
          <p className="mx-auto w-full max-w-[1440px] text-[clamp(64px,14vw,200px)] font-medium leading-[0.95] tracking-[-0.05em]">
            About{" "}
            <span
              ref={pillRef}
              className="inline-block h-[0.72em] w-[1.5em] rounded-full align-middle"
            />{" "}
            our journey.
          </p>
        </div>

        {/* The full About section — clipped to the pill, opens to full screen while pinned */}
        <div
          ref={revealRef}
          className="relative flex min-h-screen items-center bg-white"
          style={{ clipPath: "inset(50% 50% 50% 50%)" }}
        >
          {/* Small "+" marker in the margin, as on Nordå */}
          <span aria-hidden="true" className="absolute left-6 top-24 hidden text-3xl font-light leading-none md:left-10 md:block">
            +
          </span>

          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-y-8 px-6 py-16 md:grid-cols-12 md:gap-x-8 md:gap-y-0 md:px-10 md:pt-28 md:pb-12">
            {/* Headline — big, tight, flush left */}
            <h2 className="reveal text-[clamp(52px,13vw,96px)] font-medium leading-[1] tracking-[-0.045em] md:col-span-12 md:col-start-1 md:row-start-1 md:text-[clamp(64px,6.4vw,118px)]">
              About our journey.
            </h2>

            {/* Photos — square corners. Photo 2 slides up while pinned. */}
            <div className="reveal relative overflow-hidden bg-neutral-200 md:col-span-6 md:col-start-1 md:row-start-2 md:mt-12 md:aspect-[7/6] md:max-h-[50vh] md:w-full">
              <div ref={firstRef} className="will-change-transform md:absolute md:inset-0">
                <Image
                  src="/images/about-studio.jpg"
                  alt="STOARC team receiving an industry award"
                  width={0}
                  height={0}
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="block h-auto w-full md:h-full md:object-cover md:object-top"
                />
              </div>
              <div
                ref={secondRef}
                className="absolute inset-0 will-change-[clip-path]"
                style={{ clipPath: "inset(100% 0 0 0)" }}
              >
                <Image
                  src="/images/about-studio-2.jpg"
                  alt="Design Awards 2026 trophy — STOARC, winner of Restaurant Design of the Year"
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover object-top"
                />
              </div>
            </div>

            {/* Photo caption — award left, organiser right */}
            <p
              className={`${LABEL} -mt-5 flex flex-col gap-1 leading-snug md:col-span-6 md:col-start-1 md:row-start-3 md:mt-4 md:flex-row md:justify-between md:gap-6`}
            >
              <span>Restaurant Design of the Year 2026</span>
              <span className="text-neutral-500">Design Middle East Awards</span>
            </p>

            {/* Story column */}
            <div className="reveal md:col-span-5 md:col-start-8 md:row-start-2 md:row-span-2 md:pt-12">
              {/* Tabs — uppercase, active one underlined in black */}
              <div className="flex gap-8" role="tablist" aria-label="About STOARC">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    id={`tab-${t.key}`}
                    aria-selected={tab === t.key}
                    aria-controls="about-panel"
                    onClick={() => changeTab(t.key)}
                    className={`${LABEL} min-h-11 border-b-[1.5px] pb-1 transition md:min-h-0 ${FOCUS} ${
                      tab === t.key
                        ? "border-[#0a0a0a] opacity-100"
                        : "border-transparent opacity-[0.35] hover:opacity-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div
                id="about-panel"
                role="tabpanel"
                aria-labelledby={`tab-${tab}`}
                key={tab}
                className="mt-6 animate-[fadeIn_0.5s_ease] md:min-h-[150px]"
              >
                {current.paragraphs.map((p, i) => (
                  <p
                    key={p}
                    className={`mb-4 text-[16px] leading-[1.7] md:block md:text-[17px] ${
                      i > 0 && !expanded ? "hidden" : ""
                    }`}
                  >
                    {p}
                  </p>
                ))}
                {current.quote && (
                  <blockquote
                    className={`mt-5 border-l-[1.5px] border-[#0a0a0a] pl-4 text-2xl font-medium leading-tight tracking-[-0.03em] md:block md:text-3xl ${
                      expanded ? "" : "hidden"
                    }`}
                  >
                    “{current.quote}”
                  </blockquote>
                )}

                {/* Read more — phones only */}
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className={`${LABEL} mt-1 underline underline-offset-4 md:hidden ${FOCUS}`}
                    aria-expanded={expanded}
                  >
                    {expanded ? "Show less" : "Read more"}
                  </button>
                )}
              </div>

              {/* Stats — each under its own thin rule, big numbers that count up */}
              <div className="mt-12 grid grid-cols-3 gap-5 md:gap-8">
                {stats.map((s, i) => {
                  const n = parseInt(s.value, 10);
                  const suffix = s.value.replace(/^\d+/, "");
                  return (
                    <div key={s.label} className="border-t-[1.5px] border-[#0a0a0a] pt-4">
                      <p
                        className="flex items-start text-[clamp(40px,11vw,56px)] font-medium leading-none tracking-[-0.05em] tabular-nums md:text-[clamp(52px,4.8vw,84px)]"
                        aria-label={s.value}
                      >
                        <span
                          ref={(el) => {
                            numRefs.current[i] = el;
                          }}
                          data-count={n}
                          aria-hidden="true"
                        >
                          {n}
                        </span>
                        <span aria-hidden="true" className="ml-0.5 mt-[0.08em] text-[0.45em] tracking-normal">
                          {suffix}
                        </span>
                      </p>
                      <p className={`${LABEL} mt-3`} title={s.label}>
                        {s.short}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* More about us — uppercase link; the rule retracts on hover. Hidden on /about itself. */}
              {showMoreLink && (
                <Link
                  href="/about"
                  className={`${LABEL} group relative mt-12 inline-flex min-h-11 items-center gap-3 pb-1 text-[15px] after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:origin-right after:bg-current after:transition-transform after:duration-500 hover:after:scale-x-0 ${FOCUS}`}
                >
                  More about us
                  <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1.5">
                    →
                  </span>
                </Link>
              )}
            </div>
          </div>

          {/* Photo shown inside the pill — fades out as the section opens */}
          <div ref={coverRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 overflow-hidden bg-[#0a0a0a]">
            {/* The whole photo, fitted inside the capsule without cropping */}
            <Image src="/images/about-studio-2.jpg" alt="" fill sizes="100vw" className="object-contain" />
          </div>
        </div>
      </div>

      {/* Scroll distance while pinned — covers the pill opening, then the photo change */}
      <div ref={spacerRef} aria-hidden="true" className="h-[260vh] md:h-[320vh]" />
    </section>
  );
}