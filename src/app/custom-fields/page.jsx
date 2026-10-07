import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import CustomFieldsSettings from "@/features/custom-fields/components/custom-fields-settings";

export const metadata = { title: "Custom fields" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Custom fields" description="Extra details to capture on leads and forms." />
      <CustomFieldsSettings />
    </PageContainer>
  );
}
