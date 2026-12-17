// Tooth layout, surface geometry and colours for the full dental chart.
// FDI numbering; the chart is drawn as the dentist sees the patient: the
// patient's right (quadrants 1, 4, 5, 8) on the viewer's left.

export const DENTITIONS = {
  permanent: {
    upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
    lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
  },
  primary: {
    upper: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
    lower: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
  },
};

export const SURFACE_NAMES = { M: "Mesial", D: "Distal", B: "Buccal / labial", L: "Lingual / palatal", O: "Occlusal / incisal" };

const quadrant = (tooth) => Math.floor(tooth / 10);
export const isUpper = (tooth) => [1, 2, 5, 6].includes(quadrant(tooth));
// Mesial faces the midline: on the right of the box for teeth drawn left of it.
const mesialOnRight = (tooth) => [1, 4, 5, 8].includes(quadrant(tooth));
export const isAnterior = (tooth) => (quadrant(tooth) <= 4 ? tooth % 10 <= 3 : tooth % 10 <= 3);

// Which surface sits on each side of the 5-part box for this tooth.
export function surfaceSides(tooth) {
  return {
    top: isUpper(tooth) ? "B" : "L",
    bottom: isUpper(tooth) ? "L" : "B",
    left: mesialOnRight(tooth) ? "D" : "M",
    right: mesialOnRight(tooth) ? "M" : "D",
    center: "O",
  };
}

// Category colours: fill for surfaces, chip classes for whole-tooth codes.
export const TONES = {
  caries: { fill: "#E5484D", chip: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300" },
  restoration: { fill: "#3E7BFA", chip: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300" },
  endodontic: { fill: "#8E4EC6", chip: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  fracture: { fill: "#E5940B", chip: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  condition: { fill: "#12A594", chip: "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300" },
  extraction: { fill: "#6B7280", chip: "border-zinc-500/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300" },
  denture: { fill: "#D6409F", chip: "border-pink-500/30 bg-pink-500/10 text-pink-700 dark:text-pink-300" },
};

// Findings that mean the natural tooth is gone.
export const isAbsent = (f) => (f.category === "condition" && f.finding === "missing") || (f.category === "extraction" && f.finding === "extracted");

export function findingDef(catalog, f) {
  const category = catalog?.categories?.find((c) => c.key === f.category);
  const def = category?.findings.find((x) => x.key === f.finding);
  return { category, def, label: def?.label ?? f.finding, short: def?.short ?? "?" };
}
