"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Loader2, LogOut, Plus, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/hooks/use-leads-module";
import { getSecurity, getTeam, logoutUser, saveSecurity } from "@/services/team-service";

// Sign-in rules: office IP allow-list for staff, and signing people out.
export default function SecurityPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["security"], queryFn: getSecurity, select: (r) => r.data });
  const { data: team = [] } = useQuery({ queryKey: ["team"], queryFn: getTeam, select: (r) => r.data });
  const [ips, setIps] = useState([]);
  const [draft, setDraft] = useState("");
  useEffect(() => {
    if (data) setIps(data.allowed_ips);
  }, [data]);

  const save = useMutation({
    mutationFn: (list) => saveSecurity({ allowed_ips: list }),
    onSuccess: (res) => {
      queryClient.setQueryData(["security"], res);
      toast.success(res.message);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const signOut = useMutation({
    mutationFn: logoutUser,
    onSuccess: (res) => toast.success(res.data.count === 1 ? "Signed out on every device." : `${res.data.count} staff signed out on every device.`),
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const dirty = JSON.stringify(ips) !== JSON.stringify(data.allowed_ips);
  const add = (value) => {
    const v = value.trim();
    if (v && !ips.includes(v)) setIps([...ips, v]);
    setDraft("");
  };
  const lockedOut = ips.length > 0 && !ips.includes(data.your_ip);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">Staff sign-in from the clinic only</h2>
          <p className="text-sm text-muted-foreground">
            List the clinic's internet addresses. Staff can then sign in only from there. Doctors can always sign in. Leave the list empty to allow anywhere.
          </p>
        </div>
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          Your address right now: <span className="font-mono font-medium">{data.your_ip || "unknown"}</span>
          {data.your_ip && !ips.includes(data.your_ip) ? (
            <Button size="sm" variant="link" className="h-auto px-2" onClick={() => add(data.your_ip)}>
              Add it
            </Button>
          ) : null}
        </div>
        <ul className="space-y-2">
          {ips.map((ip) => (
            <li key={ip} className="flex items-center justify-between rounded-md border px-3 py-2 font-mono text-sm">
              {ip}
              <Button size="icon" variant="ghost" className="size-7" aria-label={`Remove ${ip}`} onClick={() => setIps(ips.filter((x) => x !== ip))}>
                <X className="size-4" />
              </Button>
            </li>
          ))}
          {ips.length === 0 ? <li className="text-sm text-muted-foreground">No limit: staff can sign in from anywhere.</li> : null}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add(draft);
          }}
        >
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. 203.0.113.10 or 203.0.113.0/24" className="font-mono" />
          <Button type="submit" variant="outline" disabled={!draft.trim()}>
            <Plus /> Add
          </Button>
        </form>
        {lockedOut ? <p className="text-xs text-amber-600">This device isn&rsquo;t in the list, so staff couldn&rsquo;t sign in from here.</p> : null}
        <Button onClick={() => save.mutate(ips)} disabled={!dirty || save.isLoading}>
          {save.isLoading ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Save
        </Button>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">Sign people out</h2>
          <p className="text-sm text-muted-foreground">Ends every session on every phone and computer. Use it when someone leaves or loses a device.</p>
        </div>
        <Button variant="outline" disabled={signOut.isLoading} onClick={() => signOut.mutate("staff")}>
          <LogOut /> Sign out all staff
        </Button>
        <ul className="divide-y rounded-lg border">
          {team
            .filter((u) => u.role === "staff")
            .map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="capitalize">
                  {u.fullname}
                  {!u.is_active ? <span className="ml-2 text-xs text-muted-foreground">(inactive)</span> : null}
                </span>
                <Button size="sm" variant="ghost" disabled={signOut.isLoading} onClick={() => signOut.mutate(u.id)}>
                  Sign out
                </Button>
              </li>
            ))}
        </ul>
        <p className="text-xs text-muted-foreground">To sign yourself out everywhere, use &ldquo;Log out on all devices&rdquo; in your account menu.</p>
      </section>
    </div>
  );
}
