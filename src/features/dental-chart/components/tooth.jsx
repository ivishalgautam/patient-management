"use client";
import { cn } from "@/lib/utils";
import { SURFACE_NAMES, TONES, findingDef, isAbsent, isUpper, surfaceSides } from "@/features/dental-chart/lib";

// One tooth on the odontogram: its FDI number, the classic five-surface box
// (caries and fillings fill the surfaces they're on) and short codes for
// whole-tooth findings (RCT, CR, IMP…). Missing/extracted teeth are greyed
// out and crossed.
const SHAPES = {
  top: "0,0 40,0 28,12 12,12",
  bottom: "0,40 40,40 28,28 12,28",
  left: "0,0 12,12 12,28 0,40",
  right: "40,0 28,12 28,28 40,40",
};
// Caries wins over a filling on the same surface.
const SURFACE_PRIORITY = ["caries", "restoration", "fracture"];
const CROWNED = new Set(["crown", "defective_crown", "bridge"]);

export function Tooth({ tooth, findings, catalog, selected, highlighted, onToggle }) {
  const upper = isUpper(tooth);
  const sides = surfaceSides(tooth);
  const absent = findings.some(isAbsent);
  const crown = findings.find((f) => f.category === "restoration" && CROWNED.has(f.finding));

  const fillFor = (surface) => {
    const hits = findings.filter((f) => f.surfaces?.includes(surface));
    for (const category of SURFACE_PRIORITY) {
      if (hits.some((f) => f.category === category)) return TONES[category].fill;
    }
    return null;
  };

  const codes = findings.filter((f) => !f.surfaces?.length);
  const shown = codes.slice(0, 2);
  const label = [
    `Tooth ${tooth}`,
    ...findings.map((f) => {
      const { label: name } = findingDef(catalog, f);
      return f.surfaces?.length ? `${name} (${f.surfaces.map((s) => SURFACE_NAMES[s]).join(", ")})` : name;
    }),
  ].join(". ");

  const number = (
    <span
      className={cn(
        "text-[11px] leading-none tabular-nums",
        selected ? "text-primary font-semibold" : "text-muted-foreground",
      )}
    >
      {tooth}
    </span>
  );
  const chips = (
    <div className="flex h-4 items-center justify-center gap-0.5">
      {shown.map((f) => (
        <span
          key={f.id}
          className={cn("rounded-sm border px-0.5 text-[9px] leading-[14px] font-semibold", TONES[f.category]?.chip)}
        >
          {findingDef(catalog, f).short}
        </span>
      ))}
      {codes.length > 2 && <span className="text-muted-foreground text-[9px] font-semibold">+{codes.length - 2}</span>}
    </div>
  );

  return (
    <button
      type="button"
      onClick={() => onToggle(tooth)}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      className={cn(
        "group flex w-12 flex-col items-center gap-1 rounded-md px-0.5 py-1 transition-colors outline-none",
        "hover:bg-muted focus-visible:ring-ring focus-visible:ring-2",
        selected && "bg-primary/10 ring-primary ring-1",
        highlighted && !selected && "bg-amber-500/10 ring-1 ring-amber-500/50",
      )}
    >
      {upper ? number : chips}
      <svg viewBox="-2 -2 44 44" className={cn("size-10", absent && "opacity-35")} aria-hidden="true">
        {Object.entries(SHAPES).map(([side, points]) => (
          <polygon
            key={side}
            points={points}
            className="stroke-muted-foreground/50 fill-background"
            style={fillFor(sides[side]) ? { fill: fillFor(sides[side]) } : undefined}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        ))}
        <rect
          x="12"
          y="12"
          width="16"
          height="16"
          className="stroke-muted-foreground/50 fill-background"
          style={fillFor("O") ? { fill: fillFor("O") } : undefined}
          strokeWidth="1.2"
        />
        {crown && (
          <rect x="-1" y="-1" width="42" height="42" rx="3" fill="none" stroke={TONES.restoration.fill} strokeWidth="3" />
        )}
        {absent && (
          <g className="stroke-foreground" strokeWidth="2.5" strokeLinecap="round">
            <line x1="2" y1="2" x2="38" y2="38" />
            <line x1="38" y1="2" x2="2" y2="38" />
          </g>
        )}
      </svg>
      {upper ? chips : number}
    </button>
  );
}
