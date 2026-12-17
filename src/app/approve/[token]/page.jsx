import PlanApproval from "@/features/treatments/components/plans/plan-approval";

// The patient's treatment plan approval link; no login.
export const metadata = { title: "Your treatment plan", robots: { index: false } };

export default function Page({ params }) {
  return <PlanApproval token={params.token} />;
}
