import { CalendarCheck, Magnet, Stethoscope } from "lucide-react";
import { BrandMark, BrandWordmark } from "@/components/brand";

// Sign-in layout (BW Task's auth layout): one rounded card, brand panel with
// soft colour blobs on the left, the form on the right.
const FEATURES = [
  { icon: CalendarCheck, title: "Appointments", text: "Slots, bookings and WhatsApp reminders for every clinic." },
  { icon: Stethoscope, title: "Treatments & billing", text: "Plans, visits, prescriptions, payments and advances." },
  { icon: Magnet, title: "Leads", text: "Enquiries from forms, Facebook and Google, moved to patients." },
];

export default function AuthLayout({ children }) {
  return (
    <div className="bg-background relative flex min-h-screen items-center justify-center p-4 sm:p-7">
      <div className="bg-card grid w-full max-w-6xl overflow-hidden rounded-[28px] border shadow-[0_1px_2px_rgba(16,24,40,0.04),0_24px_64px_-24px_rgba(16,24,40,0.18)] lg:grid-cols-[1.05fr_1fr] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_24px_64px_-24px_rgba(0,0,0,0.7)]">
        <div className="relative hidden flex-col justify-between gap-14 overflow-hidden bg-[linear-gradient(160deg,oklch(0.97_0.02_215),oklch(0.98_0.015_160))] p-12 lg:flex lg:p-16 dark:bg-[linear-gradient(160deg,oklch(0.24_0.03_230),oklch(0.22_0.025_170))]">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-[20%] -right-[10%] -left-[25%] h-[70%] rounded-full bg-[radial-gradient(closest-side,oklch(0.75_0.12_215/0.35),transparent)] motion-safe:animate-pulse"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-[20%] -bottom-[20%] left-[20%] h-[60%] rounded-full bg-[radial-gradient(closest-side,oklch(0.78_0.12_160/0.3),transparent)]"
          />

          <div className="relative flex items-center gap-3">
            <span className="bg-brand text-brand-ink flex size-11 items-center justify-center rounded-2xl">
              <BrandMark className="w-7" />
            </span>
            <BrandWordmark className="text-xl font-semibold tracking-tight" />
          </div>

          <div className="relative max-w-lg">
            <h1 className="text-[42px] leading-[1.1] font-bold tracking-[-0.035em] text-balance xl:text-[48px]">
              Your practice and its enquiries,{" "}
              <span className="bg-[linear-gradient(95deg,oklch(0.55_0.13_215),oklch(0.58_0.13_161))] bg-clip-text text-transparent">
                in one place
              </span>
            </h1>
            <ul className="mt-8 space-y-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-3">
                  <span className="bg-card/80 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="text-muted-foreground block text-sm">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-muted-foreground relative text-xs">Clinic, Leads and Communication portals under one sign-in.</p>
        </div>

        <div className="bg-card text-foreground flex flex-col justify-center p-8 sm:p-12 lg:p-16">
          <div className="mx-auto w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
