import { createRemoteJWKSet, jwtVerify } from "jose";
import { AUTH0_EMAIL_CLAIM } from "@/config/site";
import {
  escapeIlikePattern,
  isVerifiedEmailProviderId,
  pickCanonicalUserId,
  type LinkedUserCandidate,
} from "./auth-linking";
import { db, env } from "./supabase";

export interface AuthUser {
  id: string;
  email: string | null;
  emailVerified?: boolean;
  /** Tất cả `users.id` đã xác minh email (`google-oauth2|` / `email|`) liên kết cùng chủ sở hữu. */
  linkedOwnerIds?: string[];
}

const CANONICAL_CACHE_TTL_MS = 60_000;
const CANONICAL_CACHE_MAX_SIZE = 500;
const canonicalUserIdCache = new Map<
  string,
  { id: string; linkedOwnerIds: string[]; expiresAt: number }
>();

export {
  escapeIlikePattern,
  isVerifiedEmailProviderId,
  pickCanonicalUserId,
  type LinkedUserCandidate,
};

async function resolveCanonicalIdentity(
  rawSub: string,
  email: string | null,
): Promise<{ id: string; linkedOwnerIds: string[] }> {
  if (!isVerifiedEmailProviderId(rawSub)) {
    return { id: rawSub, linkedOwnerIds: [rawSub] };
  }
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { id: rawSub, linkedOwnerIds: [rawSub] };
  }

  const cacheKey = `${rawSub}\0${cleanEmail}`;
  const now = Date.now();
  const cached = canonicalUserIdCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return { id: cached.id, linkedOwnerIds: cached.linkedOwnerIds };
  }

  try {
    const client = db();
    const { data: userRows, error: userErr } = await client
      .from("users")
      .select("id, email, created_at")
      .ilike("email", escapeIlikePattern(cleanEmail))
      .order("created_at", { ascending: true })
      .limit(10);

    if (userErr || !userRows || userRows.length === 0) {
      return { id: rawSub, linkedOwnerIds: [rawSub] };
    }

    const candidates = (userRows as LinkedUserCandidate[]).filter(
      (row) =>
        typeof row.id === "string" &&
        isVerifiedEmailProviderId(row.id) &&
        typeof row.email === "string" &&
        row.email.trim().toLowerCase() === cleanEmail,
    );

    if (candidates.length === 0) {
      return { id: rawSub, linkedOwnerIds: [rawSub] };
    }

    let existingWeddingOwnerId: string | null = null;
    if (candidates.length >= 2) {
      const { data: weddingRow, error: weddingErr } = await client
        .from("weddings")
        .select("owner_id")
        .in(
          "owner_id",
          candidates.map((c) => c.id),
        )
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (!weddingErr && weddingRow && typeof weddingRow.owner_id === "string") {
        existingWeddingOwnerId = weddingRow.owner_id;
      }
    }

    const canonicalId = pickCanonicalUserId(
      rawSub,
      cleanEmail,
      candidates,
      existingWeddingOwnerId,
    );
    const linkedOwnerIds = Array.from(
      new Set([canonicalId, rawSub, ...candidates.map((c) => c.id)]),
    );

    if (canonicalUserIdCache.size >= CANONICAL_CACHE_MAX_SIZE) {
      canonicalUserIdCache.clear();
    }
    canonicalUserIdCache.set(cacheKey, {
      id: canonicalId,
      linkedOwnerIds,
      expiresAt: now + CANONICAL_CACHE_TTL_MS,
    });
    return { id: canonicalId, linkedOwnerIds };
  } catch {
    return { id: rawSub, linkedOwnerIds: [rawSub] };
  }
}

let keys: ReturnType<typeof createRemoteJWKSet> | null = null;

function jwks() {
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`https://${env("AUTH0_DOMAIN")}/.well-known/jwks.json`));
  }
  return keys;
}

export async function getUser(req: Request): Promise<AuthUser | null> {
  const match = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  if (!match) return null;

  try {
    const { payload } = await jwtVerify(match[1], jwks(), {
      issuer: `https://${env("AUTH0_DOMAIN")}/`,
      audience: env("AUTH0_AUDIENCE"),
      algorithms: ["RS256"],
    });
    if (typeof payload.sub !== "string") return null;
    const rawEmail = payload[AUTH0_EMAIL_CLAIM];
    const email = typeof rawEmail === "string" ? rawEmail : null;
    const rawVerified =
      payload["https://thiepcuoi/email_verified"] ?? payload.email_verified;
    const emailVerified =
      typeof rawVerified === "boolean" ? rawVerified : undefined;
    const { id: canonicalId, linkedOwnerIds } = await resolveCanonicalIdentity(
      payload.sub,
      email,
    );
    return { id: canonicalId, email, emailVerified, linkedOwnerIds };
  } catch {
    return null;
  }
}

