import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import TodayPage from "@/features/follow-ups/components/today-page";

export const metadata = { title: "Today" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Today" description="Follow-ups, appointments, plans and payments to deal with today." />
      <TodayPage />
    </PageContainer>
  );
}
