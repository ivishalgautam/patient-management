// Helpers for the dashboard home.
import { useEffect, useState } from "react";

export const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Report range for the period toggle. Weeks start on Monday.
export function periodRange(period, now = new Date()) {
  const today = isoDate(now);
  if (period === "week") {
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return { from: isoDate(monday), to: today };
  }
  if (period === "month") return { from: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)), to: today };
  return { from: today, to: today };
}

export const PERIOD_LABEL = { today: "Today", week: "This week", month: "This month" };

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const money = (n) => inr.format(Number(n) || 0);

// ₹1.2L, ₹40k: for chart labels.
export function moneyShort(n) {
  const v = Number(n) || 0;
  const short = (x, unit) => `₹${x >= 10 ? Math.round(x) : Number(x.toFixed(1))}${unit}`;
  if (v >= 1e7) return short(v / 1e7, "Cr");
  if (v >= 1e5) return short(v / 1e5, "L");
  if (v >= 1e3) return short(v / 1e3, "k");
  return `₹${v}`;
}

export const ratio = (a, b) => (b ? Math.min(1, a / b) : null);
export const pct = (r) => (r == null ? "–" : `${Math.round(r * 100)}%`);

// "09:30" -> minutes since midnight.
export const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
};
export const fromMin = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const clock = (hhmm) => {
  const m = toMin(hhmm);
  const h = Math.floor(m / 60);
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export const firstName = (name = "") => name.trim().split(/\s+/)[0] ?? "";
export const shortName = (name = "") => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] ?? "";
};
export const initials = (name = "") =>
  name
    .replace(/^dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

export const greeting = (hour) => (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");

// Ticks every 30 s so live labels ("waiting 12 min", the now line) move.
export function useNow(interval = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

export const minutesSince = (ts, now) => (ts ? Math.max(0, Math.round((now - new Date(ts)) / 60000)) : null);
export const duration = (m) => (m == null ? "" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
