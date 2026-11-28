import Link from "next/link";
import { AuthPanel } from "@/components/auth/auth-panel";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 pb-12 pt-28 sm:px-12 lg:px-20">
        <div className="w-full max-w-[380px] lg:ml-auto lg:mr-0 xl:mr-8">
          {children}
          <p className="mt-10 text-xs text-muted-foreground">
            Peer-to-peer sharing needs no account.{" "}
            <Link href="/share/transfer" className="text-foreground underline-offset-4 hover:underline">
              Send files directly
            </Link>
          </p>
        </div>
      </div>

      <aside className="hidden p-3 pt-20 lg:block">
        <AuthPanel />
      </aside>
    </main>
  );
}
