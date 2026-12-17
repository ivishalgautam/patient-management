// Periodontal chart helpers. Each side of a tooth has three sites, stored
// distal, mid, mesial. On screen sites run left to right as the dentist sees
// them, so for teeth left of the midline (quadrants 1 and 4) the mesial site
// is on the right and the order is distal, mid, mesial; to the right of the
// midline it is reversed.

export const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const SIDES = ["buccal", "lingual"];

// Screen order -> stored index (0 distal, 1 mid, 2 mesial).
export const siteOrder = (tooth) => ([1, 4].includes(Math.floor(tooth / 10)) ? [0, 1, 2] : [2, 1, 0]);

export const sideLabel = (side, upper) => (side === "buccal" ? "Buccal" : upper ? "Palatal" : "Lingual");

export function pdTone(value) {
  if (value == null) return "";
  if (value >= 6) return "text-red-600 dark:text-red-400 font-semibold";
  if (value >= 4) return "text-amber-600 dark:text-amber-400 font-semibold";
  return "";
}

const empty3 = () => [null, null, null];
const false3 = () => [false, false, false];
export const emptySide = () => ({ pd: empty3(), gm: empty3(), bop: false3(), plaque: false3() });

// Drops empty readings so saved charts stay small and valid.
export function compact(teeth) {
  const out = {};
  for (const [tooth, t] of Object.entries(teeth)) {
    const next = {};
    if (t.missing) next.missing = true;
    if (t.implant) next.implant = true;
    if (t.mobility != null) next.mobility = t.mobility;
    if (t.furcation != null) next.furcation = t.furcation;
    if (t.note?.trim()) next.note = t.note.trim();
    for (const side of SIDES) {
      const s = t[side];
      if (!s) continue;
      const kept = {};
      if (s.pd?.some((v) => v != null)) kept.pd = s.pd;
      if (s.gm?.some((v) => v != null)) kept.gm = s.gm;
      if (s.bop?.some(Boolean)) kept.bop = s.bop;
      if (s.plaque?.some(Boolean)) kept.plaque = s.plaque;
      if (Object.keys(kept).length) next[side] = kept;
    }
    if (Object.keys(next).length) out[tooth] = next;
  }
  return out;
}

// Headline numbers for an exam.
export function summarise(teeth = {}) {
  let sites = 0;
  let pdSum = 0;
  let deep4 = 0;
  let deep6 = 0;
  let bleeding = 0;
  let plaque = 0;
  let surfaces = 0;
  for (const t of Object.values(teeth)) {
    if (t.missing) continue;
    for (const side of SIDES) {
      const s = t[side];
      if (!s) continue;
      for (let i = 0; i < 3; i++) {
        const pd = s.pd?.[i];
        if (pd != null) {
          sites += 1;
          pdSum += pd;
          if (pd >= 4) deep4 += 1;
          if (pd >= 6) deep6 += 1;
        }
        if (s.pd || s.bop || s.plaque) surfaces += 1;
        if (s.bop?.[i]) bleeding += 1;
        if (s.plaque?.[i]) plaque += 1;
      }
    }
  }
  return {
    sites,
    meanPd: sites ? pdSum / sites : null,
    deep4,
    deep6,
    bopPct: surfaces ? (bleeding / surfaces) * 100 : null,
    plaquePct: surfaces ? (plaque / surfaces) * 100 : null,
  };
}
