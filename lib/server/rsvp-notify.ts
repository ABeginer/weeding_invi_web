import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db } from "./supabase";

interface RsvpNotifyPayload {
  weddingId: string;
  guestName: string;
  status: "accepted" | "declined";
  plusOnes: number;
  wishMessage?: string | null;
  /** Truyền sẵn từ route để tránh query lại bảng weddings. */
  prefetchedOwnerId?: string | null;
  prefetchedNotifyEnabled?: boolean;
  prefetchedNotifyEmailTo?: string | null;
  prefetchedWeddingSlug?: string | null;
  prefetchedSharePinEnabled?: boolean;
}

const SIMPLE_EMAIL_RE =
  /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']+$/;

function normalizeRecipientEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().slice(0, 160);
  if (!trimmed || /[\r\n]/.test(trimmed)) return "";
  return SIMPLE_EMAIL_RE.test(trimmed) ? trimmed : "";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizeEmailSubjectPart(text: string): string {
  return text.replace(/[\r\n\t]+/g, " ").trim().slice(0, 100);
}

const RSVP_GUEST_COOLDOWN_MS = 15 * 60_000; // Tối đa 1 email / khách / 15 phút
const RSVP_WEDDING_WINDOW_MS = 60 * 60_000; // Cửa sổ 1 giờ / thiệp
const RSVP_WEDDING_MAX_PER_HOUR = 20;
const rsvpGuestCooldown = new Map<string, number>();
const rsvpWeddingHourly = new Map<string, { count: number; resetAt: number }>();

function allowRsvpEmailDispatch(weddingId: string, guestName: string): boolean {
  const now = Date.now();
  const guestKey = `${weddingId}:${guestName.trim().toLowerCase().slice(0, 80)}`;
  const guestUntil = rsvpGuestCooldown.get(guestKey);
  if (guestUntil && guestUntil > now) {
    return false;
  }

  let hourly = rsvpWeddingHourly.get(weddingId);
  if (!hourly || hourly.resetAt <= now) {
    hourly = { count: 0, resetAt: now + RSVP_WEDDING_WINDOW_MS };
    rsvpWeddingHourly.set(weddingId, hourly);
  }
  if (hourly.count >= RSVP_WEDDING_MAX_PER_HOUR) {
    return false;
  }

  // Giới hạn kích thước bộ nhớ cache chống rò rỉ RAM
  if (rsvpGuestCooldown.size >= 2000) {
    const oldest = rsvpGuestCooldown.keys().next().value;
    if (oldest !== undefined) rsvpGuestCooldown.delete(oldest);
  }
  if (rsvpWeddingHourly.size >= 1000) {
    const oldest = rsvpWeddingHourly.keys().next().value;
    if (oldest !== undefined) rsvpWeddingHourly.delete(oldest);
  }

  hourly.count += 1;
  rsvpGuestCooldown.set(guestKey, now + RSVP_GUEST_COOLDOWN_MS);
  return true;
}

/**
 * Gửi email thông báo cho chủ thiệp qua Resend khi có khách mời vừa xác nhận RSVP
 * (chỉ chạy khi `content.notifyRsvpEmail === true` và đã cấu hình `RESEND_API_KEY`).
 * Tuyệt đối không ném lỗi làm ảnh hưởng phản hồi RSVP của khách.
 */
export async function notifyOwnerOfRsvp(payload: RsvpNotifyPayload): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return;
  if (!allowRsvpEmailDispatch(payload.weddingId, payload.guestName)) return;

  try {
    const client = db();
    let ownerId = payload.prefetchedOwnerId ?? "";
    let customRecipient = normalizeRecipientEmail(payload.prefetchedNotifyEmailTo);
    let weddingSlug = payload.prefetchedWeddingSlug?.trim() || "";
    let sharePinEnabled = payload.prefetchedSharePinEnabled === true;

    if (payload.prefetchedNotifyEnabled === false) {
      return;
    }

    if (
      !ownerId ||
      payload.prefetchedNotifyEnabled === undefined ||
      payload.prefetchedNotifyEmailTo === undefined
    ) {
      const { data: wedding } = await client
        .from("weddings")
        .select("owner_id, slug, content")
        .eq("id", payload.weddingId)
        .maybeSingle();

      if (!wedding) return;
      const content = (wedding.content ?? {}) as Record<string, unknown>;
      if (content.notifyRsvpEmail !== true) return;
      ownerId = String(wedding.owner_id ?? "");
      if (!customRecipient) {
        customRecipient = normalizeRecipientEmail(content.notifyRsvpEmailTo);
      }
      if (!weddingSlug && typeof wedding.slug === "string") {
        weddingSlug = wedding.slug.trim();
      }
      if (payload.prefetchedSharePinEnabled === undefined) {
        sharePinEnabled = content.sharePinEnabled === true;
      }
    }

    let recipientEmail = customRecipient;
    const isCustomRecipient = Boolean(customRecipient);

    if (!recipientEmail) {
      if (!ownerId) return;
      const { data: owner } = await client
        .from("users")
        .select("email")
        .eq("id", ownerId)
        .maybeSingle();
      recipientEmail = normalizeRecipientEmail(owner?.email);
    }

    if (!recipientEmail) return;

    const statusText =
      payload.status === "accepted" ? "Sẽ tham dự" : "Rất tiếc không thể tham dự";
    const totalAttendees = payload.plusOnes + 1;
    const headcountText =
      payload.status === "accepted"
        ? payload.plusOnes > 0
          ? ` (tổng ${totalAttendees} người — đi cùng +${payload.plusOnes})`
          : " (1 người)"
        : "";
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || "Inviwedd <noreply@inviwedd.date>";

    const footerHtml = isCustomRecipient
      ? sharePinEnabled && weddingSlug
        ? `Xem tổng hợp danh sách khách mời bằng mã PIN tại <a href="https://inviwedd.date/share/${encodeURIComponent(weddingSlug)}" style="color: #7A1C24;">inviwedd.date/share/${escapeHtml(weddingSlug)}</a>.`
        : `Phản hồi này được gửi tự động từ thiệp cưới điện tử Inviwedd. Liên hệ hỗ trợ khi cần nhận bảng tổng hợp danh sách khách mời.`
      : `Xem danh sách khách mời tại Dashboard của bạn (<a href="https://inviwedd.date/dashboard" style="color: #7A1C24;">inviwedd.date/dashboard</a>).`;

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; color: #1F1D1A;">
        <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7A1C24; font-weight: 600;">Inviwedd · Thông báo RSVP</p>
        <h2 style="margin: 8px 0 12px; font-size: 20px;">Khách mời <strong>${escapeHtml(payload.guestName)}</strong> vừa phản hồi thiệp cưới</h2>
        <div style="background: #FAF8F5; border: 1px solid #E8E2D9; border-radius: 12px; padding: 14px 16px; font-size: 14px;">
          <p style="margin: 0 0 6px;"><strong>Trạng thái:</strong> ${escapeHtml(statusText)}${escapeHtml(headcountText)}</p>
          ${payload.wishMessage ? `<p style="margin: 6px 0 0;"><strong>Lời chúc:</strong> “${escapeHtml(payload.wishMessage)}”</p>` : ""}
        </div>
        <p style="margin-top: 14px; font-size: 12px; color: #6B655E;">
          ${footerHtml}
        </p>
      </div>
    `;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject: `[Inviwedd] ${sanitizeEmailSubjectPart(payload.guestName)} vừa xác nhận ${statusText.toLowerCase()}`,
        html,
      }),
    });
  } catch {
    // Best-effort notification — không làm lỗi luồng RSVP của khách
  }
}

/**
 * Đẩy việc gửi email RSVP vào `ctx.waitUntil` trên Cloudflare Workers để không chặn response
 * và không bị Worker hủy sớm trước khi gửi xong.
 */
export function scheduleRsvpNotification(payload: RsvpNotifyPayload): void {
  if (!process.env.RESEND_API_KEY?.trim()) return;
  if (payload.prefetchedNotifyEnabled === false) return;
  const promise = notifyOwnerOfRsvp(payload);
  try {
    const cf = getCloudflareContext();
    if (cf?.ctx?.waitUntil) {
      cf.ctx.waitUntil(promise);
      return;
    }
  } catch {
    // Môi trường local Node.js không có Cloudflare context
  }
  void promise;
}
