"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SimpleSelect } from "@/features/leads/components/shared";
import { getActivity, getTeam } from "@/services/team-service";

const ACTIONS = {
  create: { label: "Added", className: "bg-emerald-100 text-emerald-900 hover:bg-emerald-100" },
  update: { label: "Changed", className: "bg-sky-100 text-sky-900 hover:bg-sky-100" },
  delete: { label: "Deleted", className: "bg-rose-100 text-rose-900 hover:bg-rose-100" },
  login: { label: "Signed in", className: "bg-muted text-foreground hover:bg-muted" },
  login_failed: { label: "Wrong password", className: "bg-amber-100 text-amber-900 hover:bg-amber-100" },
  login_blocked: { label: "Blocked sign-in", className: "bg-rose-100 text-rose-900 hover:bg-rose-100" },
};
const TYPES = [
  { value: "create", label: "Added" },
  { value: "update", label: "Changed" },
  { value: "delete", label: "Deleted" },
  { value: "sign-in", label: "Sign-ins" },
];
// "/v1/treatment-plans/:id" -> "Treatment plans"
const areaLabel = (area) => (area === "auth" ? "Account" : area.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()));
const device = (ua = "") =>
  /iphone|ipad/i.test(ua) ? "iPhone/iPad" : /android/i.test(ua) ? (/okhttp|expo/i.test(ua) ? "Android app" : "Android") : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "Mac" : ua ? "Other" : "";
const when = (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// Who did what, newest first.
export default function ActivityPage() {
  const [userId, setUserId] = useState(null);
  const [action, setAction] = useState(null);
  const [page, setPage] = useState(1);
  const { data: team = [] } = useQuery({ queryKey: ["team"], queryFn: getTeam, select: (r) => r.data });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["activity", userId, action, page],
    queryFn: () => getActivity({ user_id: userId, action, page, limit: 50 }),
    select: (r) => r.data,
    keepPreviousData: true,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <SimpleSelect
          className="w-56"
          value={userId}
          onChange={(v) => (setUserId(v), setPage(1))}
          emptyLabel="Everyone"
          options={team.map((u) => ({ value: u.id, label: u.fullname }))}
        />
        <SimpleSelect className="w-44" value={action} onChange={(v) => (setAction(v), setPage(1))} emptyLabel="All activity" options={TYPES} />
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : data.rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nothing recorded yet.</p>
      ) : (
        <div className={`overflow-x-auto rounded-xl border bg-card ${isFetching ? "opacity-70" : ""}`}>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">When</th>
                <th className="px-3 py-2 font-medium">Who</th>
                <th className="px-3 py-2 font-medium">What</th>
                <th className="px-3 py-2 font-medium">Where</th>
                <th className="px-3 py-2 font-medium">From</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => {
                const a = ACTIONS[r.action] ?? { label: r.action, className: "" };
                return (
                  <tr key={r.id} className="border-t">
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted-foreground">{when(r.created_at)}</td>
                    <td className="px-3 py-2 capitalize">{r.user_name ?? "—"}</td>
                    <td className="px-3 py-2">
                      <Badge className={a.className}>{a.label}</Badge>
                      {r.status >= 400 && !r.action.startsWith("login") ? <span className="ml-2 text-xs text-rose-600">failed</span> : null}
                    </td>
                    <td className="px-3 py-2" title={r.route}>
                      {areaLabel(r.area)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
                      {[r.ip, device(r.user_agent)].filter(Boolean).join(" · ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && pages > 1 ? (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Newer
          </Button>
          <span className="text-muted-foreground">
            Page {page} of {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Older
          </Button>
        </div>
      ) : null}
    </div>
  );
}
