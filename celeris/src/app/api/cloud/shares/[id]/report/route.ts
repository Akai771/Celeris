import { NextResponse, type NextRequest } from "next/server";
import { LIMITS, TOO_MANY, clientIp, ipHash, rateLimit } from "@/lib/abuse";
import { REPORT_REASONS } from "@/lib/cloud/constants";
import { UUID_RE, jsonError } from "@/lib/cloud/server";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ id: string }> };

// Distinct reporters needed to take a link down automatically. Low on purpose: shares are short-lived,
// and an owner whose link is wrongly blocked can simply upload again.
const REPORTS_TO_BLOCK = 3;

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return jsonError(404, "Not found.");

  const ip = clientIp(req.headers);
  if (!(await rateLimit(`report:${ip}`, LIMITS.reportIp))) return jsonError(429, TOO_MANY);

  const body = (await req.json().catch(() => null)) as { reason?: unknown; details?: unknown } | null;
  const reason = body?.reason;
  const details = typeof body?.details === "string" ? body.details.trim().slice(0, 1000) : "";
  if (typeof reason !== "string" || !REPORT_REASONS.some((r) => r.value === reason)) {
    return jsonError(400, "Choose a reason.");
  }

  const admin = createAdminClient();
  const { data: share } = await admin.from("shares").select("id, user_id, status").eq("id", id).maybeSingle();
  if (!share) return jsonError(404, "This link no longer exists.");

  const { error } = await admin.from("share_reports").insert({
    share_id: id,
    owner_id: share.user_id,
    reason,
    details: details || null,
    reporter_hash: ipHash(ip),
  });
  // 23505 = this reporter already reported this share; answer the same way.
  if (error && error.code !== "23505") {
    console.error("report insert failed", error);
    return jsonError(500, "Could not send the report.");
  }

  if (share.status === "ready") {
    const { count } = await admin.from("share_reports").select("id", { count: "exact", head: true }).eq("share_id", id);
    if ((count ?? 0) >= REPORTS_TO_BLOCK) {
      await admin.from("shares").update({ status: "blocked" }).eq("id", id).eq("status", "ready");
    }
  }

  return NextResponse.json({ ok: true });
}
