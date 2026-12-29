"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { pillars, pillarsHeading } from "@/content/pillars";
import PillarDrawing from "./PillarDrawing";

const EASE = "ease-[cubic-bezier(0.65,0,0.2,1)] motion-reduce:transition-none";

/** "Stoarc.Green" → two lines, "Stoarc." and "Green", so every name fits its arch. */
const nameLines = (name: string) => {
  const dot = name.indexOf(".");
  return dot < 0 ? [name] : [name.slice(0, dot + 1), name.slice(dot + 1)];
};

/** The five STOARC pillars as a colonnade: a row of arches.
 *  Desktop: beige arches; the one you point at, click or tab to turns brown,
 *  widens a little and shows its text. It always keeps the shape of an arch.
 *  Phone/tablet: the same five as a tap-to-open list.
 *  All text lives in src/content/pillars.ts. */
export default function Pillars() {
  const [open, setOpen] = useState(0);
  const [seen, setSeen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  // Hold the drawings until the arches are on screen
  useEffect(() => {
    if (!listRef.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(listRef.current);
    return () => io.disconnect();
  }, []);

  // Phones can close the open item; on desktop one arch always stays open
  const select = (i: number) => {
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    setOpen(!desktop && open === i ? -1 : i);
  };

  return (
    <section id="pillars" className="bg-white text-maroon">
      <div className="mx-auto max-w-[1440px] px-6 py-16 md:px-10 md:py-24">
        <h2 className="reveal font-display mb-8 text-[32px] leading-[1.1] tracking-[-0.02em] text-balance md:text-5xl xl:mb-10 xl:text-6xl">
          {pillarsHeading}
        </h2>

        <ul
          ref={listRef}
          className="flex flex-col border-t border-line lg:h-[clamp(440px,66vh,600px)] lg:flex-row lg:gap-4 lg:border-t-0"
        >
          {pillars.map(({ id, name, text, drawing }, i) => {
            const isOpen = open === i;
            return (
              <li
                key={id}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && window.matchMedia("(min-width: 1024px)").matches) setOpen(i);
                }}
                className={`relative overflow-hidden border-b border-line transition-[flex-grow,background-color,color] duration-500 lg:flex lg:min-w-0 lg:basis-0 lg:flex-col lg:justify-end lg:rounded-t-full lg:border-b-0 lg:pb-9 ${EASE} ${
                  isOpen ? "bg-maroon text-white lg:grow-[2]" : "lg:grow lg:bg-gold"
                }`}
              >
                <h3 className="font-display">
                  {/* On desktop the button covers the whole arch */}
                  <button
                    type="button"
                    onClick={() => select(i)}
                    aria-expanded={isOpen}
                    aria-controls={`pillar-${id}`}
                    aria-label={name}
                    className="flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-4 px-5 text-left text-xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current
                               lg:flex-col lg:justify-end lg:gap-5 lg:px-0 lg:text-center lg:text-2xl lg:leading-tight lg:after:absolute lg:after:inset-0 lg:after:rounded-t-full lg:after:content-[''] lg:focus-visible:outline-none lg:focus-visible:after:outline-2 lg:focus-visible:after:-outline-offset-[6px] lg:focus-visible:after:outline-current"
                  >
                    <PillarDrawing
                      name={drawing}
                      drawn={seen}
                      className={`hidden h-28 w-28 shrink-0 transition-colors duration-500 lg:block xl:h-36 xl:w-36 ${
                        isOpen ? "text-gold" : "text-maroon"
                      }`}
                    />
                    <span>
                      {nameLines(name).map((line) => (
                        <span key={line} className="lg:block">
                          {line}
                        </span>
                      ))}
                    </span>
                    <Plus
                      className={`h-5 w-5 shrink-0 transition-transform duration-300 lg:hidden motion-reduce:transition-none ${
                        isOpen ? "rotate-45 text-gold" : ""
                      }`}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                </h3>

                <div
                  id={`pillar-${id}`}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-500 ${EASE} ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div
                      className={`flex flex-col items-center px-5 pb-8 transition-opacity motion-reduce:transition-none lg:px-0 lg:pb-0 ${
                        isOpen ? "opacity-100 delay-200 duration-500" : "opacity-0 duration-150"
                      }`}
                    >
                      <PillarDrawing
                        name={drawing}
                        drawn={seen && isOpen}
                        className="mb-6 h-44 w-44 text-gold lg:hidden"
                      />
                      {/* Fixed width on desktop, so the text never re-wraps while the arch moves */}
                      <p className="max-w-[36ch] text-center text-base leading-relaxed lg:w-[250px] lg:pt-4 lg:text-[15px] lg:leading-normal xl:w-[280px] xl:text-base">
                        {text}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
