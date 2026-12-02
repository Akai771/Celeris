import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset password - Celeris", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot password?"
      description="We'll email you a link to set a new one."
      footer={<Link href="/auth/login" className="text-primary hover:underline">Back to sign in</Link>}
    >
      <ForgotForm />
    </AuthCard>
  );
}
