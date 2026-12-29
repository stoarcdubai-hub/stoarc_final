/** The five STOARC pillars. Edit names, text and order here; the section updates itself. */
export type PillarDrawingName = "terraces" | "timber" | "sun" | "tower" | "layers";

export type Pillar = {
  id: string;
  name: string;
  text: string;
  /** Which line drawing appears inside the arch (see components/PillarDrawing.tsx). */
  drawing: PillarDrawingName;
};

export const pillarsHeading = "Five ways we think about building";

export const pillars: Pillar[] = [
  {
    id: "green",
    name: "Stoarc.Green",
    text: "Integrating nature, landscape and ecological thinking into the built environment.",
    drawing: "terraces",
  },
  {
    id: "co2",
    name: "Stoarc.CO2",
    text: "Reducing the carbon impact of the built environment through informed design decisions and material selection.",
    drawing: "timber",
  },
  {
    id: "sustainable",
    name: "Stoarc.Sustainable",
    text: "Integrating environmental responsibility and building performance into the architectural design process.",
    drawing: "sun",
  },
  {
    id: "code",
    name: "Stoarc.Code",
    text: "Integrating computational thinking, digital technologies and intelligent workflows into the design process.",
    drawing: "tower",
  },
  {
    id: "materials",
    name: "Stoarc.Materials",
    text: "Exploring the relationship between materiality, sustainability, technology, craftsmanship and architectural expression.",
    drawing: "layers",
  },
];
