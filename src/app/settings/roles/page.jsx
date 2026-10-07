import PageContainer from "@/components/layout/page-container";
import RolesPage from "@/features/roles/components/roles-page";

export const metadata = { title: "Roles & permissions" };

export default function Page() {
  return (
    <PageContainer plain>
      <RolesPage />
    </PageContainer>
  );
}
