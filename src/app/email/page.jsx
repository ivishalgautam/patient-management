import { Suspense } from "react";
import PageContainer from "@/components/layout/page-container";
import EmailInbox from "@/features/email/components/email-inbox";

export const metadata = { title: "Email" };

export default function Page() {
  return (
    <PageContainer plain>
      <Suspense>
        <EmailInbox />
      </Suspense>
    </PageContainer>
  );
}
