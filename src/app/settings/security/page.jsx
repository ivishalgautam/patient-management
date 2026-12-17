import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import SecurityPage from "@/features/team/components/security-page";

export const metadata = { title: "Sign-in security" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Sign-in security" description="Who can sign in from where, and signing people out." />
      <SecurityPage />
    </PageContainer>
  );
}
