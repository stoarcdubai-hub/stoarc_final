"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** How much the hero shrinks by the time it has scrolled away (0.1 = 10% smaller). */
const SHRINK = 0.1;
/** Corner rounding at the end, in px. */
const RADIUS = 28;
/** How dark it gets at the end (0–1). */
const SHADE = 0.6;

/** Scroll-out for the hero: while you scroll past it, the hero stays in place, shrinks into a
 *  rounded card and darkens, and the next section slides up over it.
 *  Works because the hero <section> clips this layer at its own bottom edge (overflow-hidden). */
export default function HeroScroll({ children }: { children: ReactNode }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const shade = shadeRef.current;
    const section = layer?.parentElement;
    if (!layer || !shade || !section) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const update = () => {
      raf = 0;
      if (still.matches) {
        layer.style.transform = "";
        layer.style.borderRadius = "";
        shade.style.opacity = "0";
        return;
      }
      const h = section.offsetHeight;
      // How far the hero has scrolled up, in px (0 → its full height).
      const y = Math.min(h, Math.max(0, -section.getBoundingClientRect().top));
      const p = h ? y / h : 0;

      // Move down as much as the page moved up (so it looks pinned), then shrink from the top centre.
      layer.style.transform = `translate3d(0, ${y}px, 0) scale(${1 - SHRINK * p})`;
      layer.style.borderRadius = `${RADIUS * Math.min(1, p * 3)}px`;
      shade.style.opacity = String(SHADE * p);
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

  return (
    <div ref={layerRef} className="relative min-h-[100svh] origin-top overflow-hidden will-change-transform">
      {children}
      <div ref={shadeRef} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black opacity-0" />
    </div>
  );
}