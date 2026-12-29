import { Instrument_Serif, Jost, Playfair_Display } from "next/font/google";

/** Shared fonts — load each once here and import where needed.
 *  To swap a font, change it in this file only.
 *  Free stand-ins: Playfair Display → Juana, Jost → Izmir, Instrument Serif → Editorial New. */

/** Headings and large text. */
export const serif = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-stoarc-heading",
  display: "swap",
});

/** Body text and project details. */
export const sans = Jost({ subsets: ["latin"], variable: "--font-stoarc-body", display: "swap" });

/** Small uppercase links and labels use the body font too. */
export const mono = sans;

/** Quotes and small accents. */
export const accent = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});
