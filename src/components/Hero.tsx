import Link from "next/link";
import { media } from "@/content/media";
import { site } from "@/content/site";
import { mono, sans, serif } from "@/app/fonts";
import LazyVideo from "./LazyVideo";
import HeroScroll from "./HeroScroll";
import Preloader from "./Preloader";

/** Entrance: hidden until the loading screen lifts (<html data-loaded>), then fades up into place.
 *  Each element gets its own delay. Without JavaScript, Preloader's <noscript> shows everything. */
const REVEAL =
  "hero-reveal opacity-0 translate-y-[0.18em] blur-[6px] transition-[opacity,transform,filter] duration-700 ease-out " +
  "[html[data-loaded]_&]:translate-y-0 [html[data-loaded]_&]:opacity-100 [html[data-loaded]_&]:[filter:none] motion-reduce:transition-none";

/** Time between letters, in ms. */
const STEP = 45;

/** A word split into letters that appear one after another, starting at `start` ms. */
function Letters({ text, start }: { text: string; start: number }) {
  return (
    <>
      {text.split("").map((ch, i) => (
        <span key={i} className={`inline-block ${REVEAL}`} style={{ transitionDelay: `${start + i * STEP}ms` }}>
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </>
  );
}

/** Visible keyboard focus on the dark hero. */
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sand";

/** Section 1: loading screen, then full-screen background video. The tagline is split into big words spread
 *  around a framed video window in the middle (first word top-left, middle words right,
 *  last word bottom-centre next to the short sentence). */
export default function Hero() {
  // "Architecture that lasts" → ["Architecture", "that", "lasts"]. Works for any tagline length.
  const words = site.tagline.split(" ");
  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : "";
  const middle = words.slice(1, -1).join(" ");

  // Entrance order: first word → middle → last, then the window, sentence and button.
  const tFirst = 100;
  const tMiddle = tFirst + first.length * STEP + 150;
  const tLast = tMiddle + middle.length * STEP + 150;
  const tRest = tLast + last.length * STEP + 100;

  const word = `${serif.className} block font-normal leading-[0.85] tracking-[-0.02em] text-sand text-[clamp(64px,16vw,96px)] md:text-[clamp(80px,10.5vw,190px)]`;

  return (
    <section className="relative min-h-[100svh] w-full overflow-hidden bg-ink text-white">
      <Preloader />

      {/* Everything below shrinks into a card and darkens while the page scrolls past */}
      <HeroScroll>

      {/* Background video: plays on all devices (phones and PC).
          Zoomed from top-left to crop out the ✦ mark. */}
      <div className="absolute inset-0" aria-hidden="true">
        <LazyVideo className="h-full w-full origin-top-left scale-[1.15] object-cover" src={media.hero.video} eager />
      </div>

      {/* Darken so the words and the window stand out */}
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/55 to-transparent" aria-hidden="true" />

      {/* Full tagline for screen readers and search engines; the spread-out words below are visual only */}
      <h1 className="sr-only">{site.tagline}</h1>

      <div
        className="relative mx-auto grid min-h-[100svh] max-w-[1440px] grid-cols-1 content-center gap-y-6 px-5 pt-24 pb-8 sm:px-6
                   md:grid-cols-12 md:grid-rows-[1fr_auto_1fr_auto] md:content-stretch md:gap-x-6 md:gap-y-0 md:px-10 md:pt-28 md:pb-10 2xl:max-w-[1680px]"
      >
        {/* First word — top left */}
        <span aria-hidden="true" className={`${word} md:col-span-8 md:col-start-2 md:row-start-1 md:self-end md:pb-6`}>
          <Letters text={first} start={tFirst} />
        </span>

        {/* Centre: framed video window — Phone full width · PC 4 of 12 columns */}
        <div
          className={`group relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-ink shadow-2xl md:col-span-4 md:col-start-5 md:row-start-2 ${REVEAL}`}
          style={{ transitionDelay: `${tRest}ms` }}
        >
          {/* eager = starts downloading immediately; zoomed to crop out the ✦ mark */}
          <LazyVideo
            className="absolute inset-0 h-full w-full origin-top-left scale-[1.15] object-cover transition duration-700 group-hover:scale-[1.2] motion-reduce:transition-none motion-reduce:group-hover:scale-[1.15]"
            src={media.hero.insetVideo}
            eager
          />
          <div className="absolute inset-0 bg-ink/25" aria-hidden="true" />
          <Link
            href="/#about"
            className={`absolute inset-0 flex items-center justify-center rounded-xl ${FOCUS}`}
            aria-label="Watch our story"
          >
            <span
              className={`${mono.className} flex items-center gap-2 border-b border-sand pb-1 text-xs uppercase tracking-[0.12em] text-sand transition group-hover:border-white group-hover:text-white`}
            >
              Our story <span aria-hidden="true">▶</span>
            </span>
          </Link>
        </div>

        {/* Middle word(s) — right of the window */}
        {middle && (
          <span
            aria-hidden="true"
            className={`${word} justify-self-end md:col-span-3 md:col-start-10 md:row-start-2 md:self-center md:justify-self-start`}
          >
            <Letters text={middle} start={tMiddle} />
          </span>
        )}

        {/* Last word — bottom centre */}
        {last && (
          <span aria-hidden="true" className={`${word} md:col-span-4 md:col-start-5 md:row-start-3 md:self-start md:pt-6`}>
            <Letters text={last} start={tLast} />
          </span>
        )}

        {/* Short sentence — next to the last word */}
        <p
          style={{ transitionDelay: `${tRest + 150}ms` }}
          className={`${sans.className} ${REVEAL} max-w-xs text-base leading-relaxed text-sand/90 md:col-span-3 md:col-start-9 md:row-start-3 md:self-start md:pt-10 2xl:text-lg`}
        >
          Homes, workplaces and public spaces designed with lasting materials and quiet clarity.
        </p>

        {/* Bottom bar: scroll hint left, main button centre */}
        <div
          style={{ transitionDelay: `${tRest + 300}ms` }}
          className={`${mono.className} ${REVEAL} hidden items-end gap-3 text-xs uppercase tracking-[0.12em] text-sand/70 md:col-span-2 md:row-start-4 md:flex`}
          aria-hidden="true"
        >
          <span className="h-10 w-px animate-pulse bg-sand/70 motion-reduce:animate-none" />
          Scroll
        </div>
        {/* Wrapper carries the entrance delay, so the button's own hover stays instant */}
        <div
          style={{ transitionDelay: `${tRest + 300}ms` }}
          className={`${REVEAL} md:col-span-4 md:col-start-5 md:row-start-4 md:self-end md:justify-self-center`}
        >
          <Link
            href="/projects"
            className={`${mono.className} ${FOCUS} inline-flex min-h-12 w-fit items-center rounded-full border border-sand/60 bg-ink/30 px-7 text-xs uppercase tracking-[0.12em] text-sand backdrop-blur-sm transition hover:bg-sand hover:text-ink`}
          >
            View projects
          </Link>
        </div>
      </div>
      </HeroScroll>
    </section>
  );
}