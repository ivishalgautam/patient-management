import { Suspense } from "react";
import PageContainer from "@/components/layout/page-container";
import WhatsappInbox from "@/features/whatsapp/components/whatsapp-inbox";

export const metadata = { title: "WhatsApp" };

export default function Page() {
  return (
    <PageContainer plain>
      <Suspense>
        <WhatsappInbox />
      </Suspense>
    </PageContainer>
  );
}
