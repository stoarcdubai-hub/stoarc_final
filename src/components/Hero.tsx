import Link from "next/link";
import { site } from "@/content/site";
import { sans, serif } from "@/app/fonts";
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

/** Section 1: loading screen, then full-screen background video with the tagline as one large headline
 *  (first word on line one, the rest on line two), and a short sentence and link beside it. */
export default function Hero() {
  // "Architecture that lasts" → "Architecture" / "that lasts". Works for any tagline length.
  const [first, ...others] = site.tagline.split(" ");
  const rest = others.join(" ");

  // Entrance order: line one → line two → sentence and link.
  const tFirst = 100;
  const tRest = tFirst + first.length * STEP + 100;
  const tText = tRest + rest.length * STEP + 100;

  return (
    <section className="relative min-h-[100svh] w-full overflow-hidden bg-ink text-white">
      <Preloader />

      {/* Everything below shrinks into a card and darkens while the page scrolls past */}
      <HeroScroll>

      {/* Background video: plays on all devices (phones and PC).
          Zoomed from top-left to crop out the ✦ mark. */}
      <div className="absolute inset-0" aria-hidden="true">
        <LazyVideo className="h-full w-full origin-top-left scale-[1.15] object-cover" src="https://videos.pexels.com/video-files/32917086/14028793_2560_1440_30fps.mp4" eager />
      </div>

      {/* Darken so the words stand out */}
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/55 to-transparent" aria-hidden="true" />

      {/* Full tagline for screen readers and search engines; the large words below are visual only */}
      <h1 className="sr-only">{site.tagline}</h1>

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1440px] flex-col justify-end px-6 pb-14 pt-28 md:px-10 md:pb-16">
        {/* Headline, on the same left edge as the rest of the page */}
        <p
          aria-hidden="true"
          className={`${serif.className} whitespace-nowrap text-[clamp(46px,15.4vw,118px)] font-normal leading-[1.02] tracking-[-0.02em] text-sand md:text-[clamp(96px,11.5vw,184px)]`}
        >
          <span className="block">
            <Letters text={first} start={tFirst} />
          </span>
          {rest && (
            <span className="block">
              <Letters text={rest} start={tRest} />
            </span>
          )}
        </p>

        {/* Sentence and link, under a thin line */}
        <div
          style={{ transitionDelay: `${tText}ms` }}
          className={`${sans.className} ${REVEAL} mt-8 flex flex-col gap-6 border-t border-sand/35 pt-6 md:mt-10 md:flex-row md:items-center md:justify-between`}
        >
          <p className="max-w-[46ch] text-base leading-relaxed text-sand md:text-lg">
            Homes, workplaces and public spaces designed with lasting materials and quiet clarity.
          </p>
          <Link
            href="/#about"
            className={`inline-flex min-h-12 shrink-0 items-center self-start rounded-full border border-sand/60 px-7 text-base text-sand transition-colors hover:border-gold hover:bg-gold hover:text-ink md:self-auto ${FOCUS}`}
          >
            Our story
          </Link>
        </div>
      </div>
      </HeroScroll>
    </section>
  );
}
