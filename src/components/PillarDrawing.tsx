import type { PillarDrawingName } from "@/content/pillars";

/* Line drawings for the pillars, on a 240 × 240 sheet. Each entry is a list of SVG paths,
   in the order they are drawn. */

const n = (v: number) => v.toFixed(1);
const times = <T,>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
const circle = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;

/** Stepped terraces with planting on every level. */
const terraces = [
  "M10 214H230",
  ...times(4, (i) => {
    const x = 74 + i * 26;
    const y = 214 - (i + 1) * 40;
    return `M${x} ${y + 40}V${y}H214V${y + 40}M${x - 6} ${y}H220`;
  }),
  ...times(4, (i) => {
    const x = 74 + i * 26;
    const y = 214 - (i + 1) * 40;
    const bumps = i === 3 ? 5 : 2;
    return `M${x} ${y}${"q0 -13 6.5 -13q6.5 0 6.5 13".repeat(bumps)}`;
  }),
  ...times(4, (i) => `M${108 + i * 26} ${214 - i * 40}v-40M${134 + i * 20} ${214 - i * 40}v-40`),
  "M38 214V138M38 176L52 160M38 188L24 172",
  circle(38, 126, 24),
  circle(54, 150, 13),
  circle(22, 158, 13),
];

/** Growth rings of a log: timber keeps carbon stored. */
const timber = [
  ...times(9, (i) => {
    const size = 100 - i * 11;
    const points = times(60, (k) => {
      const a = (k / 60) * Math.PI * 2;
      const r = size * (1 + 0.045 * Math.sin(2 * a + 1 + i * 0.12) + 0.025 * Math.sin(5 * a + i * 0.3));
      return `${n(120 + i * 1.4 + r * Math.cos(a))} ${n(120 - i * 1.2 + r * Math.sin(a))}`;
    });
    return `M${points.join("L")}Z`;
  }),
  "M131 110L168 84L190 58",
  "M131 110L112 150L106 186",
  "M131 110L92 98",
];

/** Sun path over a shaded house, with air moving through it. */
const sun = [
  "M10 200H230",
  "M16 150A106 106 0 0 1 224 150",
  circle(45, 82, 8),
  circle(120, 46, 12),
  circle(195, 82, 8),
  "M62 200V122M178 200V122M46 122H194V112H46Z",
  "M62 162H122M122 200V122",
  "M52 90L78 140M60 86L86 136",
  "M28 184C62 164 82 188 112 180S158 138 212 150",
  "M204 144L212 150L205 157",
  "M28 194C66 178 86 196 116 190S166 154 206 166",
  ...times(4, (i) => `M${36 + i * 48} 200l-10 12m22 -12l-10 12`),
];

/** A tower that twists floor by floor, set by one rule. */
const floors = times(15, (i) => {
  const size = 58 - i * 1.7;
  return times(4, (k) => {
    const a = (i * 6 * Math.PI) / 180 + (k * Math.PI) / 2 + 0.3;
    return [120 + size * Math.cos(a), 204 - i * 11.6 + size * 0.36 * Math.sin(a)] as const;
  });
});
const tower = [
  ...floors.map((f) => `M${f.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`),
  ...times(4, (k) => `M${floors.map((f) => `${n(f[k][0])} ${n(f[k][1])}`).join("L")}`),
];

/** A wall cut back to show stone, insulation, brick and timber. */
const layers = [
  "M10 214H230",
  "M22 214V30H62V214M22 76H62M22 128H62M22 172H62M42 30V76M34 76V128M48 128V172M38 172V214",
  "M72 214V62H100V214",
  `M72 74${"l28 10l-28 10".repeat(7)}`,
  "M110 214V94H164V214",
  ...times(9, (i) => `M110 ${106 + i * 12}H164M${i % 2 ? 128 : 146} ${94 + i * 12}v12`),
  "M174 214V126H218V214",
  "M184 126V214M196 126C190 150 202 178 196 214M207 126C213 156 201 184 207 214",
];

const drawings: Record<PillarDrawingName, string[]> = { terraces, timber, sun, tower, layers };

/** Draws itself in gold when `drawn` turns true. */
export default function PillarDrawing({ name, drawn, className = "" }: { name: PillarDrawingName; drawn: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 240 240" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {drawings[name].map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          strokeDasharray={1}
          className="transition-[stroke-dashoffset,opacity] ease-in-out motion-reduce:transition-none"
          style={{
            strokeDashoffset: drawn ? 0 : 1,
            opacity: drawn ? 1 : 0,
            transitionDuration: drawn ? "1100ms, 150ms" : "250ms, 250ms",
            transitionDelay: drawn ? `${250 + i * 55}ms` : "0ms",
          }}
        />
      ))}
    </svg>
  );
}