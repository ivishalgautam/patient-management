import LoginForm from "@/features/auth/components/login-form";
import AuthLayout from "@/components/layout/auth-layout";

export default function Home() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
//
