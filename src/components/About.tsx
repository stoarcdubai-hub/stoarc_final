"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { accent, sans } from "@/app/fonts";
import { site } from "@/content/site";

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

/** Both photos are 4:5, so they match in height and are never cropped. */
const photos = [
  { src: "/images/about-studio.jpg", alt: "STOARC team receiving an industry award" },
  {
    src: "/images/about-studio-2.jpg",
    alt: "Design Awards 2026 trophy — STOARC, winner of Restaurant Design of the Year",
  },
];

const stats = [
  { value: "15+", label: "Years of experience" },
  { value: "200+", label: "Projects delivered" },
  { value: "12+", label: "Countries" },
];

/** Visible keyboard focus. */
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-maroon";
/** Small uppercase label style used for tabs, caption and link. */
const LABEL = "text-[13px] font-medium uppercase tracking-[0.02em]";

/** About Our Journey.
 *  Phone: heading → photos → caption → tabs and text → stats → link.
 *  Desktop: heading on top, photos on the left, story on the right, stats in one row below. */
export default function About({ showMoreLink = true }: { showMoreLink?: boolean }) {
  const [tab, setTab] = useState<TabKey>("history");
  const [expanded, setExpanded] = useState(false);
  const current = content[tab];
  const hasMore = current.paragraphs.length > 1 || !!current.quote;

  const changeTab = (key: TabKey) => {
    setTab(key);
    setExpanded(false);
  };

  return (
    <section id="about" className={`${sans.className} relative bg-white text-maroon`}>
      <div className="mx-auto w-full max-w-[1440px] px-6 py-24 md:px-10 md:py-32">
        <h2 className="reveal font-display text-[clamp(44px,11vw,72px)] leading-[1.05] tracking-[-0.02em] lg:text-[clamp(72px,6.4vw,104px)]">
          About our journey.
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-x-8">
          {/* Photos and award caption */}
          <figure className="reveal lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6">
              {photos.map((photo) => (
                <div key={photo.src} className="relative aspect-[4/5] overflow-hidden bg-maroon/10">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(min-width: 1024px) 29vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
            <figcaption className={`${LABEL} mt-4 flex flex-col gap-1 leading-snug sm:flex-row sm:justify-between sm:gap-6`}>
              <span>Restaurant Design of the Year 2026</span>
              <span className="text-maroon/70">Design Middle East Awards</span>
            </figcaption>
          </figure>

          {/* Story */}
          <div className="reveal lg:col-span-5 lg:pl-8">
            <div className="flex gap-8 border-b border-line" role="tablist" aria-label="About STOARC">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  id={`tab-${t.key}`}
                  aria-selected={tab === t.key}
                  aria-controls="about-panel"
                  onClick={() => changeTab(t.key)}
                  className={`${LABEL} -mb-px min-h-11 border-b-2 transition ${FOCUS} ${
                    tab === t.key ? "border-maroon" : "border-transparent text-maroon/70 hover:text-maroon"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div id="about-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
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
                  className={`${accent.className} mt-6 border-l-2 border-line pl-4 text-3xl italic leading-tight md:block ${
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
                  className={`${LABEL} min-h-11 underline underline-offset-4 md:hidden ${FOCUS}`}
                  aria-expanded={expanded}
                >
                  {expanded ? "Show less" : "Read more"}
                </button>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
            {/* Hidden on /about itself */}
            {showMoreLink && (
              <Link
                href="/about"
                className={`${LABEL} group inline-flex min-h-11 items-center gap-3 border-b-2 border-maroon ${FOCUS}`}
              >
                More about us
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1.5">
                  →
                </span>
              </Link>
            )}
            <a
              href={site.profile.href}
              target="_blank"
              rel="noopener"
              className={`${LABEL} inline-flex min-h-11 items-center border-b-2 border-line transition-colors hover:border-maroon ${FOCUS}`}
            >
              Business profile
            </a>
            </div>
          </div>
        </div>

        {/* Stats — one even row */}
        <dl className="reveal mt-16 grid grid-cols-3 gap-4 border-t border-line pt-8 md:gap-8 lg:mt-20">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-3 text-sm leading-snug text-maroon/70 md:text-base">{s.label}</dt>
              <dd className="font-display text-[clamp(36px,10vw,56px)] leading-none tracking-[-0.02em] lg:text-[72px]">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}