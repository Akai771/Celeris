import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in - Celeris", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <AuthCard
      title={<>Welcome <span className="text-primary">back</span></>}
      description="Sign in to use timed cloud uploads."
      footer={<>No account? <Link href="/auth/signup" className="text-primary hover:underline">Create one</Link></>}
    >
      <LoginForm next={next} initialError={error} />
    </AuthCard>
  );
}
