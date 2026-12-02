import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create account - Celeris", robots: { index: false, follow: false } };

export default function SignupPage() {
  return (
    <AuthCard
      title={<>Create your <span className="text-primary">account</span></>}
      description="Upload encrypted files that delete themselves."
      footer={<>Already have an account? <Link href="/auth/login" className="text-primary hover:underline">Sign in</Link></>}
    >
      <SignupForm />
    </AuthCard>
  );
}
