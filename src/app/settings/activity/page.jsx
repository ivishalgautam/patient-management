import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import ActivityPage from "@/features/team/components/activity-page";

export const metadata = { title: "Activity log" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Activity log" description="Every change and sign-in, newest first." />
      <ActivityPage />
    </PageContainer>
  );
}
