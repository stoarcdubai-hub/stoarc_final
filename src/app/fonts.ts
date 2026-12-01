import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";

/** Shared fonts — load each once here and import where needed.
 *  To swap a font, change it in this file only. */

/** Display serif: hero words, About headline, quotes, stat numbers. */
export const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

/** Clean sans for sentences. */
export const sans = Inter({ subsets: ["latin"], display: "swap" });

/** Typewriter-style mono for small uppercase links and buttons. */
export const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });