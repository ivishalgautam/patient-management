import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <h2 className="text-xl font-semibold">Page not found</h2>
      <Link className="text-sm underline" href="/dashboard">
        Back to dashboard
      </Link>
    </div>
  );
}
