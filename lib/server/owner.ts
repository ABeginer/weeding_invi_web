import { json } from "./http";
import { db } from "./supabase";

export type Plan = "free" | "pro" | "vip";
export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "PLAN_LIMIT";

export function coded(message: string, code: ErrorCode, status: number): Response {
  return json({ error: message, code }, status);
}

export function isPaid(plan: Plan): boolean {
  return plan === "pro" || plan === "vip";
}

export async function ownedWedding(
  userId: string,
  weddingId: string,
): Promise<{ id: string; plan: Plan; parent_wedding_id: string | null } | null> {
  const client = db();
  const { data, error } = await client
    .from("weddings")
    .select("id, plan, parent_wedding_id")
    .eq("id", weddingId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (
    error &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      /\bparent_wedding_id\b/i.test(error.message ?? ""))
  ) {
    const fallback = await client
      .from("weddings")
      .select("id, plan")
      .eq("id", weddingId)
      .eq("owner_id", userId)
      .maybeSingle();
    if (fallback.error) throw fallback.error;
    if (!fallback.data) return null;
    return {
      id: String(fallback.data.id),
      plan: fallback.data.plan as Plan,
      parent_wedding_id: null,
    };
  }

  if (error) throw error;
  return (
    (data as { id: string; plan: Plan; parent_wedding_id: string | null } | null) ??
    null
  );
}
