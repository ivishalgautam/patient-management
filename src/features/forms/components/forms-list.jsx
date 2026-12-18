"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDeleteForm, useForms } from "@/hooks/use-leads-module";
import { toast } from "@/lib/toast";

export default function FormsList() {
  const { data: forms = [], isLoading } = useForms();
  const remove = useDeleteForm();
  const copy = (url) => navigator.clipboard.writeText(url).then(() => toast.success("Link copied."));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Lead forms</h2>
          <p className="text-sm text-muted-foreground">Embed on your website or share a link; every submission becomes a lead.</p>
        </div>
        <Link href="/forms/create" className={buttonVariants()}>
          <Plus className="mr-1 h-4 w-4" /> New form
        </Link>
      </div>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Goes to</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submissions</TableHead>
              <TableHead>Leads</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {!isLoading && forms.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No forms yet.
                </TableCell>
              </TableRow>
            )}
            {forms.map((f) => (
              <TableRow key={f.id}>
                <TableCell>
                  <Link href={`/forms/${f.id}`} className="font-medium hover:underline">
                    {f.name}
                  </Link>
                </TableCell>
                <TableCell className="text-sm">
                  {f.pipeline_name} → {f.stage_name}
                </TableCell>
                <TableCell className="text-sm">{f.is_active ? "Live" : "Paused"}</TableCell>
                <TableCell>{f.submissions}</TableCell>
                <TableCell>{f.leads}</TableCell>
                <TableCell className="space-x-1 text-right">
                  <Button size="sm" variant="outline" onClick={() => copy(f.share_url)}>
                    Copy link
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => window.confirm("Delete this form?") && remove.mutate(f.id)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
