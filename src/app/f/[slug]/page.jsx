import PublicForm from "@/features/forms/components/public-form";

// Public lead form (share link / iframe embed); no dashboard chrome or login.
export const metadata = { title: "Enquiry", robots: { index: false } };

export default function Page({ params }) {
  return <PublicForm slug={params.slug} />;
}
