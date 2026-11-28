"use client";

import { useTransition, useState } from "react";
import { Button } from "@/components/ui/button";
import { OAUTH_PROVIDERS } from "@/lib/auth-providers";
import { signInWithOAuth } from "@/app/auth/actions";

export function OAuthButtons({ next }: { next?: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  if (OAUTH_PROVIDERS.length === 0) return null;

  return (
    <div className="space-y-3">
      {OAUTH_PROVIDERS.map((p) => (
        <Button
          key={p.id}
          type="button"
          variant="outline"
          className="h-11 w-full rounded-full bg-background/60"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await signInWithOAuth(p.id, next);
              if (res?.error) setError(res.error);
            })
          }
        >
          {p.label}
        </Button>
      ))}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
