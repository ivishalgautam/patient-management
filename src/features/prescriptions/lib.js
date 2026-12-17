// When to take a medicine. 1-0-1 = morning and night (Indian prescription
// shorthand); the last three are older records' values.
export const FREQUENCIES = [
  { value: "1-0-0", label: "1-0-0 · Morning" },
  { value: "0-0-1", label: "0-0-1 · Night" },
  { value: "1-0-1", label: "1-0-1 · Twice a day" },
  { value: "1-1-1", label: "1-1-1 · Three times" },
  { value: "0-1-0", label: "0-1-0 · Afternoon" },
  { value: "1-1-1-1", label: "1-1-1-1 · Four times" },
  { value: "sos", label: "SOS · When needed" },
  { value: "stat", label: "Stat · Once now" },
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
];

export const frequencyLabel = (value) => FREQUENCIES.find((f) => f.value === value)?.label ?? value ?? "";

// Older records hold a bare number of mg.
export const dosageText = (dosage) => (dosage && /^\d+(\.\d+)?$/.test(String(dosage).trim()) ? `${dosage} mg` : dosage ?? "");

export const FORMS = ["Tablet", "Capsule", "Syrup", "Mouthwash", "Gargle", "Gel", "Paste", "Toothpaste", "Ointment", "Drops", "Injection"];

// A prescription row filled from a library medicine.
export const rowFromMedicine = (m) => ({
  medicine_name: m.name,
  dosage: m.dosage ?? "",
  tablet_amount: m.tablet_amount ?? 1,
  frequency: m.frequency ?? "1-0-1",
  duration: m.duration ?? 3,
  notes: m.notes ?? "",
});
