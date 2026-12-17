import ConsentSign from "@/features/consents/components/consent-sign";

// A patient's consent form signing link; no login.
export const metadata = { title: "Consent form", robots: { index: false } };

export default function Page({ params }) {
  return <ConsentSign token={params.token} />;
}
