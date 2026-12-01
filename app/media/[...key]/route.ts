import { getCloudflareContext } from "@opennextjs/cloudflare";
import { fail, route } from "@/lib/server/http";
import { getDefaultEdgeCache } from "@/lib/server/edge-cache";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import {
  getMediaMetadata,
  getMediaStream,
  isValidMediaStorageKey,
  MUSIC_MEDIA_KEY_RE,
} from "@/lib/server/storage";
import { db } from "@/lib/server/supabase";
import { isWeddingSuspendedRow } from "@/lib/server/weddings";

type Ctx = { params: Promise<{ key: string[] }> };

const IMMUTABLE_CACHE_CONTROL =
  "public, max-age=31536000, s-maxage=31536000, immutable";
const ALBUM_CACHE_CONTROL = "public, max-age=300, s-maxage=300";

const ALBUM_KEY_RE =
  /^weddings\/([0-9a-f-]{36})\/album\/([0-9a-f-]{36})\.[a-z0-9]+$/i;

interface AlbumModCacheEntry {
  expiresAt: number;
  suspended: boolean;
  plan: string;
  approvalMode: string;
  moderation: Record<string, unknown>;
}
const ALBUM_MOD_CACHE = new Map<string, AlbumModCacheEntry>();
const ALBUM_MOD_TTL_MS = 20_000;
const ALBUM_MOD_MAX_KEYS = 500;

async function isAlbumPhotoBlocked(weddingId: string, photoId: string): Promise<boolean> {
  const now = Date.now();
  let entry = ALBUM_MOD_CACHE.get(weddingId);
  if (!entry || entry.expiresAt <= now) {
    try {
      const { data: wedding } = await db()
        .from("weddings")
        .select("plan, content, suspended")
        .eq("id", weddingId)
        .maybeSingle();
      if (!wedding) return true;
      const rawContent =
        wedding.content && typeof wedding.content === "object"
          ? (wedding.content as Record<string, unknown>)
          : {};
      entry = {
        expiresAt: now + ALBUM_MOD_TTL_MS,
        suspended: isWeddingSuspendedRow(wedding),
        plan: typeof wedding.plan === "string" ? wedding.plan : "free",
        approvalMode:
          typeof rawContent.photoApprovalMode === "string"
            ? rawContent.photoApprovalMode
            : "manual",
        moderation:
          rawContent.photoModeration && typeof rawContent.photoModeration === "object"
            ? (rawContent.photoModeration as Record<string, unknown>)
            : {},
      };
      if (ALBUM_MOD_CACHE.size >= ALBUM_MOD_MAX_KEYS) {
        const oldest = ALBUM_MOD_CACHE.keys().next().value;
        if (oldest !== undefined) ALBUM_MOD_CACHE.delete(oldest);
      }
      ALBUM_MOD_CACHE.set(weddingId, entry);
    } catch {
      return false;
    }
  }
  if (entry.suspended) return true;
  const status = entry.moderation[photoId];
  if (status === "hidden") return true;
  if (entry.plan === "vip" && entry.approvalMode === "manual" && status === "pending") {
    return true;
  }
  return false;
}

export const GET = route(async (req: Request, { params }: Ctx) => {
  const { key } = await params;
  if (!Array.isArray(key) || key.length === 0) {
    return fail("Không tìm thấy ảnh.", 404);
  }

  const storageKey = key.join("/");
  if (!isValidMediaStorageKey(storageKey)) {
    return fail("Không tìm thấy ảnh.", 404);
  }

  const albumMatch = ALBUM_KEY_RE.exec(storageKey);
  const cacheControl = albumMatch ? ALBUM_CACHE_CONTROL : IMMUTABLE_CACHE_CONTROL;

  const isAudio = MUSIC_MEDIA_KEY_RE.test(storageKey);
  // Chỉ hỗ trợ HTTP Range (206) cho tệp âm thanh .mp3 (iOS Safari); ảnh bất biến luôn ưu tiên Edge Cache
  const rangeHeader = isAudio ? req.headers.get("range") : null;

  const cache = !rangeHeader ? getDefaultEdgeCache() : null;
  const cacheKey = cache
    ? new Request(new URL(req.url).toString(), { method: "GET" })
    : null;
  if (cache && cacheKey) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch {
      // Cache lỗi không được làm hỏng request ảnh.
    }
  }

  // Với ảnh album khách mời, kiểm tra duyệt/ẩn song song với đọc R2 + cache 20s theo weddingId
  const albumCheckPromise = albumMatch
    ? isAlbumPhotoBlocked(albumMatch[1], albumMatch[2])
    : Promise.resolve(false);

  // Hỗ trợ HTTP Range (206 Partial Content) bằng R2 native range stream — không nạp nguyên file vào RAM Worker
  if (rangeHeader) {
    const limited = rateLimit(req, "media-range", 60, 60_000);
    if (!limited.ok) return tooManyRequests(limited);

    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const meta = await getMediaMetadata(storageKey);
      if (!meta) return fail("Không tìm thấy tệp.", 404);
      const totalLength = meta.size;
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2]
        ? Math.min(totalLength - 1, Number.parseInt(match[2], 10))
        : totalLength - 1;

      if (
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        start <= end &&
        start < totalLength
      ) {
        const length = end - start + 1;
        const ranged = await getMediaStream(storageKey, { offset: start, length });
        if (!ranged) return fail("Không tìm thấy tệp.", 404);
        return new Response(ranged.body as BodyInit, {
          status: 206,
          headers: {
            "Content-Type": ranged.contentType,
            "Content-Length": String(length),
            "Content-Range": `bytes ${start}-${end}/${totalLength}`,
            "Accept-Ranges": "bytes",
            "Cache-Control": cacheControl,
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
      return new Response(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${totalLength}`,
        },
      });
    }
  }

  const [isBlocked, obj] = await Promise.all([
    albumCheckPromise,
    getMediaStream(storageKey),
  ]);
  if (isBlocked) {
    if (obj?.body && typeof (obj.body as ReadableStream).cancel === "function") {
      void (obj.body as ReadableStream).cancel().catch(() => { });
    }
    return fail("Không tìm thấy ảnh.", 404);
  }
  if (!obj) {
    return fail("Không tìm thấy ảnh.", 404);
  }

  const response = new Response(obj.body as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": obj.contentType,
      "Content-Length": String(obj.size),
      "Accept-Ranges": isAudio ? "bytes" : "none",
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });

  if (cache && cacheKey) {
    const putPromise = cache.put(cacheKey, response.clone()).catch(() => undefined);
    try {
      const cf = getCloudflareContext();
      if (cf?.ctx?.waitUntil) {
        cf.ctx.waitUntil(putPromise);
      } else {
        void putPromise;
      }
    } catch {
      void putPromise;
    }
  }

  return response;
});

