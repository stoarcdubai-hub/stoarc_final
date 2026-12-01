"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { serif } from "@/app/fonts";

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
/** Visible keyboard focus for the tabs and links. */
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A36A]";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Gentle ease: soft start and end, no sudden jump in the middle. */
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Section 4: About Our Journey.
 *  Intro: big "About ( pill ) our journey" title. The pill is a window onto the section.
 *  Scroll: the section pins, the whole About section opens out of the pill to full screen,
 *  then photo 2 slides up over photo 1, then the page continues.
 *  Phone: heading → photo → caption → tabs → short text + Read more → stats → link.
 *  Desktop: big italic headline across the top; photo on the left, story, stats and link on the right. */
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

  // Pinned scroll: while the section is held in place, progress 0 → 1
  // first opens the section out of the pill, then swaps photo 1 for photo 2.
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
    // Reduced motion: no capsule opening or photo slide — the section is simply shown open.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      // Phone: pin with the heading at the top (as in the design).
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

  const changeTab = (key: TabKey) => {
    setTab(key);
    setExpanded(false);
  };

  return (
    <section ref={sectionRef} id="about" className="relative bg-sand">
      {/* Pinned box */}
      <div ref={stickyRef} className="sticky top-0">
        {/* Intro title — sits behind the section; the pill is where the section shows through */}
        <div
          ref={introRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 flex h-screen items-center px-6 md:px-10"
        >
          <p
            className={`${serif.className} mx-auto w-full max-w-[1440px] text-[clamp(64px,15vw,200px)] font-normal leading-[0.9] tracking-[-0.02em]`}
          >
            About{" "}
            <span
              ref={pillRef}
              className="inline-block h-[0.72em] w-[1.5em] rounded-full align-middle"
            />{" "}
            our journey
          </p>
        </div>

        {/* The full About section — clipped to the pill, opens to full screen while pinned */}
        <div
          ref={revealRef}
          className="relative flex min-h-screen items-center bg-ink text-sand"
          style={{ clipPath: "inset(50% 50% 50% 50%)" }}
        >
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-y-8 px-6 py-16 md:grid-cols-12 md:gap-x-8 md:gap-y-0 md:px-10 md:pt-28 md:pb-12">
            {/* Big italic headline — overlaps the photo on desktop, like an editorial spread */}
            <h2
              className={`${serif.className} reveal relative z-10 text-[clamp(56px,8.5vw,148px)] md:text-[clamp(64px,6.6vw,120px)] font-normal italic leading-[0.88] tracking-[-0.03em] md:col-span-12 md:row-start-1`}
            >
              About our
              <span className="block pl-[14vw] md:pl-[16%]">journey</span>
            </h2>

            {/* Photos — phone: height follows photo 1, no crop; desktop: frame on the left under the headline.
                Photo 2 slides up while pinned. */}
            <div className="reveal relative overflow-hidden rounded-xl bg-line md:col-span-6 md:col-start-1 md:row-start-2 md:mt-8 md:aspect-[7/6] md:max-h-[52vh] md:w-full md:rounded-none">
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

            {/* Photo caption — says what the photo is */}
            <p className="-mt-5 text-sm leading-snug text-sand/60 md:col-span-6 md:col-start-1 md:row-start-3 md:mt-3">
              Restaurant Design of the Year 2026, Design Middle East Awards
            </p>

            {/* Story column */}
            <div className="reveal md:col-span-5 md:col-start-8 md:row-start-2 md:row-span-2 md:pt-8">
              {/* Tabs — plain text, active one underlined */}
              <div className="flex gap-6" role="tablist" aria-label="About STOARC">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    id={`tab-${t.key}`}
                    aria-selected={tab === t.key}
                    aria-controls="about-panel"
                    onClick={() => changeTab(t.key)}
                    className={`min-h-11 border-b pb-1 text-sm transition md:min-h-0 ${FOCUS} ${
                      tab === t.key
                        ? "border-[#C6A36A] text-sand"
                        : "border-transparent text-sand/50 hover:text-sand"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Tab content — first line indented, like a printed page */}
              <div
                id="about-panel"
                role="tabpanel"
                aria-labelledby={`tab-${tab}`}
                key={tab}
                className="mt-5 animate-[fadeIn_0.5s_ease] md:min-h-[150px]"
              >
                {current.paragraphs.map((p, i) => (
                  <p
                    key={p}
                    className={`mb-3 text-[15px] leading-relaxed text-sand/80 md:block md:text-base ${
                      i === 0 ? "indent-[25%]" : ""
                    } ${i > 0 && !expanded ? "hidden" : ""}`}
                  >
                    {p}
                  </p>
                ))}
                {current.quote && (
                  <blockquote
                    className={`${serif.className} mt-4 border-l border-sand/40 pl-4 text-xl italic text-sand md:mt-5 md:block md:text-2xl ${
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
                    className={`mt-1 text-sm text-sand underline underline-offset-4 md:hidden ${FOCUS}`}
                    aria-expanded={expanded}
                  >
                    {expanded ? "Show less" : "Read more"}
                  </button>
                )}
              </div>

              {/* Stats — thin rule, no boxes */}
              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-sand/20 pt-5">
                {stats.map((s) => (
                  <div key={s.label}>
                    <p className={`${serif.className} text-[36px] leading-none md:text-[44px]`}>{s.value}</p>
                    <p className="mt-2 text-sm text-sand/60">
                      <span className="md:hidden">{s.short}</span>
                      <span className="hidden md:inline">{s.label}</span>
                    </p>
                  </div>
                ))}
              </div>

              {/* More about us — underlined text link. Hidden on the /about page itself. */}
              {showMoreLink && (
                <Link
                  href="/about"
                  className={`mt-8 inline-flex min-h-11 items-center border-b border-sand pb-1 text-base transition hover:border-[#C6A36A] hover:text-[#C6A36A] ${FOCUS}`}
                >
                  More about us
                </Link>
              )}
            </div>
          </div>

          {/* Photo shown inside the pill — fades out as the section opens */}
          <div ref={coverRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 overflow-hidden">
            {/* Soft blurred copy fills the empty sides of the capsule */}
            <Image
              src="/images/about-studio-2.jpg"
              alt=""
              fill
              sizes="100vw"
              className="scale-110 object-cover opacity-60 blur-xl"
            />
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