"use client";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useClinicOptions, usePracticeFeatures, useSetPracticeFeature } from "@/hooks/use-leads-module";
import { SimpleSelect } from "@/features/leads/components/shared";

const LINKS = {
  google_leads: [
    { href: "/settings/integrations", label: "Set up a Google Ads lead form" },
    { href: "/settings/lead-imports", label: "Import leads from a sheet or CSV" },
  ],
};

const OVERRIDE = [
  { value: "inherit", label: "Same as practice" },
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

// Optional add-ons: on/off for the whole practice, with per-clinic overrides.
export default function PracticeAddons() {
  const { data: features = [], isLoading } = usePracticeFeatures();
  const { data: clinics = [] } = useClinicOptions();
  const set = useSetPracticeFeature();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Add-ons</h2>
        <p className="text-sm text-muted-foreground">Optional features you can switch on for the practice or for single clinics.</p>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {features.map((feature) => (
        <Card key={feature.key}>
          <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
            <div>
              <CardTitle className="text-base">{feature.name}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
            </div>
            <label className="flex shrink-0 items-center gap-2 text-sm">
              <Switch
                checked={feature.enabled}
                disabled={set.isLoading}
                onCheckedChange={(checked) => set.mutate({ key: feature.key, enabled: checked })}
                aria-label={`${feature.name} for the whole practice`}
              />
              Whole practice
            </label>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {clinics.length > 1 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Per clinic</p>
                {clinics.map((clinic) => {
                  const override = feature.clinics.find((c) => c.clinic_id === clinic.id);
                  const value = override ? (override.enabled ? "on" : "off") : "inherit";
                  return (
                    <div key={clinic.id} className="flex items-center justify-between gap-3">
                      <span>{clinic.name}</span>
                      <div className="w-44">
                        <SimpleSelect
                          value={value}
                          onChange={(v) =>
                            set.mutate(
                              v === "inherit" || !v
                                ? { key: feature.key, clinic_id: clinic.id, reset: true }
                                : { key: feature.key, clinic_id: clinic.id, enabled: v === "on" },
                            )
                          }
                          options={OVERRIDE}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {(LINKS[feature.key] ?? []).length > 0 && (
              <div className="flex flex-wrap gap-4">
                {LINKS[feature.key].map((l) => (
                  <Link key={l.href} href={l.href} className="text-sm underline">
                    {l.label}
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
