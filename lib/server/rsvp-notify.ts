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
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Gửi email thông báo cho chủ thiệp qua Resend khi có khách mời vừa xác nhận RSVP
 * (chỉ chạy khi `content.notifyRsvpEmail === true` và đã cấu hình `RESEND_API_KEY`).
 * Tuyệt đối không ném lỗi làm ảnh hưởng phản hồi RSVP của khách.
 */
export async function notifyOwnerOfRsvp(payload: RsvpNotifyPayload): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return;

  try {
    const client = db();
    let ownerId = payload.prefetchedOwnerId ?? "";

    if (payload.prefetchedNotifyEnabled === false) {
      return;
    }

    if (!ownerId || payload.prefetchedNotifyEnabled === undefined) {
      const { data: wedding } = await client
        .from("weddings")
        .select("owner_id, slug, content")
        .eq("id", payload.weddingId)
        .maybeSingle();

      if (!wedding) return;
      const content = (wedding.content ?? {}) as Record<string, unknown>;
      if (content.notifyRsvpEmail !== true) return;
      ownerId = String(wedding.owner_id ?? "");
    }

    if (!ownerId) return;

    const { data: owner } = await client
      .from("users")
      .select("email")
      .eq("id", ownerId)
      .maybeSingle();

    const ownerEmail = typeof owner?.email === "string" ? owner.email.trim() : "";
    if (!ownerEmail) return;

    const statusText =
      payload.status === "accepted" ? "Sẽ tham dự" : "Rất tiếc không thể tham dự";
    const headcountText =
      payload.status === "accepted" && payload.plusOnes > 0
        ? ` (đi cùng +${payload.plusOnes} người)`
        : "";
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || "Inviwedd <noreply@inviwedd.date>";

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; color: #1F1D1A;">
        <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7A1C24; font-weight: 600;">Inviwedd · Thông báo RSVP</p>
        <h2 style="margin: 8px 0 12px; font-size: 20px;">Khách mời <strong>${escapeHtml(payload.guestName)}</strong> vừa phản hồi thiệp cưới</h2>
        <div style="background: #FAF8F5; border: 1px solid #E8E2D9; border-radius: 12px; padding: 14px 16px; font-size: 14px;">
          <p style="margin: 0 0 6px;"><strong>Trạng thái:</strong> ${escapeHtml(statusText)}${escapeHtml(headcountText)}</p>
          ${payload.wishMessage ? `<p style="margin: 6px 0 0;"><strong>Lời chúc:</strong> “${escapeHtml(payload.wishMessage)}”</p>` : ""}
        </div>
        <p style="margin-top: 14px; font-size: 12px; color: #6B655E;">
          Xem danh sách khách mời tại Dashboard của bạn (<a href="https://inviwedd.date/dashboard" style="color: #7A1C24;">inviwedd.date/dashboard</a>).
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
        to: [ownerEmail],
        subject: `[Inviwedd] ${payload.guestName} vừa xác nhận ${statusText.toLowerCase()}`,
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
