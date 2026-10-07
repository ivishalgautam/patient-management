"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useAssignRole,
  useCreateRole,
  useDeleteRole,
  usePermissionCatalogue,
  useRoleMembers,
  useRoles,
  useUpdateRole,
} from "@/hooks/use-leads-module";
import { SimpleSelect } from "@/features/leads/components/shared";

// Built-in roles are shown read-only; practice roles extend Staff and can
// be edited, assigned to staff members and deleted when unused.
export default function RolesPage() {
  const { data: roles = [] } = useRoles();
  const [selectedId, setSelectedId] = useState(null);
  const [creating, setCreating] = useState(false);
  const selected = roles.find((r) => r.id === selectedId) ?? roles[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Roles &amp; permissions</h2>
        <p className="text-sm text-muted-foreground">
          Decide what each team member can do. Built-in roles can&apos;t be changed; create your own role to give staff more or fewer
          permissions.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Roles</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
              <Plus className="mr-1 h-4 w-4" /> New
            </Button>
          </CardHeader>
          <CardContent className="space-y-1">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm ${
                  selected?.id === r.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted/50"
                }`}
              >
                <span>
                  {r.name}
                  {r.is_system && <span className="ml-2 text-xs font-normal text-muted-foreground">Built-in</span>}
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">{r.member_count}</span>
              </button>
            ))}
          </CardContent>
        </Card>

        {selected && <RoleEditor key={selected.id} role={selected} onDeleted={() => setSelectedId(null)} />}
      </div>

      <TeamCard roles={roles} />
      <CreateRoleDialog open={creating} onOpenChange={setCreating} roles={roles} onCreated={(id) => setSelectedId(id)} />
    </div>
  );
}

function RoleEditor({ role, onDeleted }) {
  const { data: catalogue = [] } = usePermissionCatalogue();
  const [name, setName] = useState(role.name);
  const [permissions, setPermissions] = useState(role.permissions);
  const save = useUpdateRole();
  const remove = useDeleteRole({ onSuccess: onDeleted });
  useEffect(() => {
    setName(role.name);
    setPermissions(role.permissions);
  }, [role]);

  const readOnly = !role.editable;
  const dirty = name.trim() !== role.name || [...permissions].sort().join() !== [...role.permissions].sort().join();
  const toggle = (key, on) => setPermissions((p) => (on ? [...new Set([...p, key])] : p.filter((k) => k !== key)));

  return (
    <Card>
      <CardHeader className="space-y-3 pb-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {readOnly ? (
            <CardTitle className="text-base">{role.name}</CardTitle>
          ) : (
            <div className="w-full max-w-xs space-y-1">
              <Label htmlFor="role-name">Role name</Label>
              <Input id="role-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          {!readOnly && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={remove.isLoading}
                onClick={() => window.confirm(`Delete the role "${role.name}"?`) && remove.mutate(role.id)}
                aria-label="Delete role"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                disabled={!dirty || !name.trim() || save.isLoading}
                onClick={() => save.mutate({ id: role.id, name: name.trim(), permissions })}
              >
                Save
              </Button>
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {readOnly && role.key === "doctor"
            ? "Built-in role for the practice owner. It always has every practice permission."
            : readOnly
            ? "Built-in role, shared by every practice. To change what staff can do, create a role from it and assign it below."
            : `Based on Staff. ${role.member_count} team member${role.member_count === 1 ? "" : "s"} use${role.member_count === 1 ? "s" : ""} this role.`}
        </p>
      </CardHeader>
      <CardContent className="grid gap-5 md:grid-cols-2">
        {catalogue.map((group) => {
          const shown = group.permissions.filter((p) => p.assignable || role.permissions.includes(p.key));
          if (!shown.length) return null;
          return (
            <fieldset key={group.name} className="space-y-2">
              <legend className="mb-1 text-sm font-medium">{group.name}</legend>
              {shown.map((p) => (
                <label key={p.key} className="flex items-start gap-2 text-sm">
                  <Checkbox
                    className="mt-0.5"
                    checked={permissions.includes(p.key)}
                    disabled={readOnly || !p.assignable}
                    onCheckedChange={(on) => toggle(p.key, !!on)}
                  />
                  <span>
                    {p.description}
                    <span className="block font-mono text-[11px] text-muted-foreground/70">{p.key}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          );
        })}
      </CardContent>
    </Card>
  );
}

function CreateRoleDialog({ open, onOpenChange, roles, onCreated }) {
  const [name, setName] = useState("");
  const [copyFrom, setCopyFrom] = useState(null);
  const create = useCreateRole({
    onSuccess: (res) => {
      onOpenChange(false);
      setName("");
      onCreated(res.data.id);
    },
  });
  const sources = roles.filter((r) => r.key !== "doctor");
  const source = copyFrom ?? sources.find((r) => r.key === "staff")?.id;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New role</DialogTitle>
          <DialogDescription>Starts with the permissions of the role you copy; adjust them afterwards.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="new-role-name">Name</Label>
            <Input id="new-role-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Receptionist, Lead manager" />
          </div>
          <div className="space-y-1.5">
            <Label>Copy permissions from</Label>
            <SimpleSelect value={source} onChange={setCopyFrom} options={sources.map((r) => ({ value: r.id, label: r.name }))} />
          </div>
        </div>
        <DialogFooter>
          <Button disabled={!name.trim() || !source || create.isLoading} onClick={() => create.mutate({ name: name.trim(), copy_from: source })}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TeamCard({ roles }) {
  const { data: members = [] } = useRoleMembers();
  const assign = useAssignRole();
  const staffRoles = roles.filter((r) => r.key === "staff" || r.editable);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Team</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead className="w-64">Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  {m.fullname}
                  {!m.is_active && <span className="ml-2 text-xs text-muted-foreground">Inactive</span>}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{m.username}</TableCell>
                <TableCell>
                  {m.role === "staff" ? (
                    <SimpleSelect
                      value={m.role_id}
                      onChange={(roleId) => roleId && roleId !== m.role_id && assign.mutate({ userId: m.id, roleId })}
                      options={staffRoles.map((r) => ({ value: r.id, label: r.name }))}
                    />
                  ) : (
                    <span className="text-sm">{m.role_name}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
