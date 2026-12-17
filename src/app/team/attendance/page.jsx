import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import AttendancePage from "@/features/team/components/attendance-page";

export const metadata = { title: "Attendance" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Attendance" description="Check-in and check-out times for the month." />
      <AttendancePage />
    </PageContainer>
  );
}
