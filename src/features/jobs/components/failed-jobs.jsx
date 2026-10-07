"use client";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFailedJobs, useRetryJob } from "@/hooks/use-leads-module";
import { formatDateTime } from "@/features/leads/components/shared";

const QUEUE_LABELS = {
  "whatsapp.send": "WhatsApp message",
  "reminders.send": "Appointment reminder",
  "integrations.process": "Integration delivery",
  "integrations.fb-pull-sync": "Facebook sync",
  "leads.import": "Lead import",
};

// Background jobs that failed after all retries; retry re-queues them.
export default function FailedJobs() {
  const { data } = useFailedJobs({ limit: 50 });
  const retry = useRetryJob();
  const jobs = data?.data ?? [];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Failed background jobs</h2>
        <p className="text-sm text-muted-foreground">Messages, reminders and integration work that didn&apos;t succeed after retrying.</p>
      </div>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Failed at</TableHead>
              <TableHead>Attempts</TableHead>
              <TableHead>Error</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No failed jobs.
                </TableCell>
              </TableRow>
            )}
            {jobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell>{QUEUE_LABELS[job.queue] ?? job.queue}</TableCell>
                <TableCell className="text-sm">{formatDateTime(job.completed_on)}</TableCell>
                <TableCell>{job.retry_count + 1}</TableCell>
                <TableCell className="max-w-md truncate text-xs text-muted-foreground" title={job.output?.message ?? ""}>
                  {job.output?.message ?? "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" disabled={retry.isLoading} onClick={() => retry.mutate(job.id)}>
                    Retry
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
