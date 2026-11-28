"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { LogOut, Moon, Sun, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useThemeToggle } from "@/components/CustomComponents/skiper26";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signOut } from "@/app/auth/actions";

function useUserEmail() {
  // undefined = still loading, null = signed out
  const [email, setEmail] = useState<string | null | undefined>(isSupabaseConfigured ? undefined : null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setEmail(session?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  return email;
}

export function UserMenu() {
  const email = useUserEmail();
  const { isDark, setCrazyDarkTheme, setCrazyLightTheme } = useThemeToggle({ variant: "circle", start: "top-right" });
  const toggleTheme = isDark ? setCrazyLightTheme : setCrazyDarkTheme;
  const ThemeIcon = isDark ? Sun : Moon;
  const [signingOut, startSignOut] = useTransition();

  // Reserve the avatar's space while the session loads, so the header does not jump.
  if (email === undefined) return <div className="size-9 rounded-full bg-secondary/60 animate-pulse" aria-hidden />;

  if (!email) {
    return (
      <div className="flex items-center gap-1">
        <Button asChild size="sm" className="rounded-full px-4 font-semibold">
          <Link href="/auth/login">Sign in</Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          <ThemeIcon />
        </Button>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="size-9 rounded-full bg-primary/15 text-primary font-semibold uppercase ring-1 ring-primary/30 transition hover:bg-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {email[0]}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block text-xs text-muted-foreground">Signed in as</span>
          <span className="block truncate font-medium" title={email}>{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserRound /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggleTheme}>
          <ThemeIcon /> {isDark ? "Light mode" : "Dark mode"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={signingOut}
          onSelect={() => startSignOut(() => signOut())}
          className="text-red-500 focus:text-red-500 [&_svg]:text-red-500"
        >
          <LogOut /> {signingOut ? "Logging out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
