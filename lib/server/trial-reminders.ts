import { db } from "./supabase";

const MS_PER_HOUR = 60 * 60 * 1000;
const REMINDER_WINDOW_HOURS = 24;
const MAX_BATCH = 100;

interface TrialWeddingRow {
  id: string;
  owner_id: string;
  slug: string;
  trial_expires_at: string | null;
  content: Record<string, unknown> | null;
}

export interface TrialReminderSummary {
  scanned: number;
  sentBeforeExpiry: number;
  sentAfterExpiry: number;
  skipped: number;
  failed: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function extractCoupleName(content: Record<string, unknown> | null): string {
  const couple =
    content && typeof content.couple === "object" && content.couple !== null
      ? (content.couple as Record<string, unknown>)
      : null;
  const groom = typeof couple?.groomName === "string" ? couple.groomName.trim() : "";
  const bride = typeof couple?.brideName === "string" ? couple.brideName.trim() : "";
  if (groom && bride) return `${groom} & ${bride}`;
  return groom || bride || "hai bạn";
}

function buildReminderEmailHtml(params: {
  kind: "before_1d" | "expired";
  coupleName: string;
  weddingId: string;
}): { subject: string; html: string } {
  const dashboardUrl = `https://inviwedd.date/dashboard/weddings/${encodeURIComponent(params.weddingId)}`;
  const cleanCoupleSubject = params.coupleName.replace(/[\r\n\t]+/g, " ").trim().slice(0, 100);
  const safeCouple = escapeHtml(params.coupleName);

  if (params.kind === "before_1d") {
    return {
      subject: `[Inviwedd] Thiệp cưới ${cleanCoupleSubject} còn 1 ngày dùng thử Standard`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 540px; margin: 0 auto; color: #1F1D1A; line-height: 1.6;">
          <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7A1C24; font-weight: 600;">Inviwedd · Nhắc gia hạn dùng thử</p>
          <h2 style="margin: 8px 0 12px; font-size: 20px;">Thiệp cưới <strong>${safeCouple}</strong> sắp hết 5 ngày dùng thử</h2>
          <p style="font-size: 14px; color: #4A433C;">
            Chỉ còn khoảng <strong>24 giờ</strong> nữa là thời gian trải nghiệm gói Standard (159.000đ) kết thúc.
            Sau khi hết hạn, link chung và chức năng thêm khách mời sẽ tạm khóa, còn toàn bộ ảnh cưới, danh sách khách, ảnh QR và nhạc riêng bạn đã chuẩn bị vẫn được <strong>giữ nguyên 100%</strong>.
          </p>
          <div style="margin: 20px 0;">
            <a href="${dashboardUrl}" style="display: inline-block; background: #7A1C24; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 999px; font-weight: 600; font-size: 14px;">
              Kích hoạt bản chính thức (159.000đ) →
            </a>
          </div>
          <p style="font-size: 12px; color: #6B655E;">
            Thanh toán VietQR tự động kích hoạt sau 1–3 giây, giữ nguyên toàn bộ đường link đã gửi khách.
          </p>
        </div>
      `,
    };
  }

  return {
    subject: `[Inviwedd] Bản dùng thử thiệp cưới ${cleanCoupleSubject} đã kết thúc`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 540px; margin: 0 auto; color: #1F1D1A; line-height: 1.6;">
        <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #7A1C24; font-weight: 600;">Inviwedd · Hết hạn dùng thử 5 ngày</p>
        <h2 style="margin: 8px 0 12px; font-size: 20px;">Bản dùng thử thiệp <strong>${safeCouple}</strong> đã kết thúc</h2>
        <p style="font-size: 14px; color: #4A433C;">
          Thời gian trải nghiệm 5 ngày Standard đã hết. Hiện tại link chung và chức năng thêm khách mời đang tạm khóa, các link khách mời cá nhân giới hạn 10 lượt xem/link.
          Toàn bộ ảnh cưới, ảnh QR, nhạc riêng, Chuyện chúng mình và danh sách khách của hai bạn vẫn được <strong>lưu giữ an toàn 100%</strong>.
        </p>
        <div style="margin: 20px 0;">
          <a href="${dashboardUrl}" style="display: inline-block; background: #7A1C24; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 999px; font-weight: 600; font-size: 14px;">
            Nâng cấp Standard để mở khóa ngay →
          </a>
        </div>
        <p style="font-size: 12px; color: #6B655E;">
          Nếu cần hỗ trợ gấp, hai bạn có thể nhắn trực tiếp qua Zalo trên trang quản lý thiệp.
        </p>
      </div>
    `,
  };
}

/**
 * Quét các thiệp Standard dùng thử 5 ngày và gửi email qua Resend:
 * 1) Nhắc nhở trước 1 ngày hết hạn (0 < hoursLeft <= 24)
 * 2) Thông báo sau khi đã hết hạn (trial_expires_at <= now)
 * Gắn cờ timestamp trong `content` để đảm bảo mỗi loại chỉ gửi đúng 1 lần.
 */
export async function sendTrialExpirationReminders(options?: {
  nowMs?: number;
  apiKey?: string;
  fromEmail?: string;
}): Promise<TrialReminderSummary> {
  const summary: TrialReminderSummary = {
    scanned: 0,
    sentBeforeExpiry: 0,
    sentAfterExpiry: 0,
    skipped: 0,
    failed: 0,
  };

  const apiKey = (options?.apiKey ?? process.env.RESEND_API_KEY ?? "").trim();
  if (!apiKey) {
    return summary;
  }

  const fromEmail =
    (options?.fromEmail ?? process.env.RESEND_FROM_EMAIL ?? "").trim() ||
    "Inviwedd <noreply@inviwedd.date>";
  const nowMs = options?.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const windowEndIso = new Date(nowMs + REMINDER_WINDOW_HOURS * MS_PER_HOUR).toISOString();

  const client = db();
  const { data: rows, error } = await client
    .from("weddings")
    .select("id, owner_id, slug, trial_expires_at, content")
    .eq("plan", "free")
    .eq("trial_plan", "pro")
    .not("trial_expires_at", "is", null)
    .lte("trial_expires_at", windowEndIso)
    .limit(MAX_BATCH);

  if (error) throw error;
  const weddings = (rows ?? []) as TrialWeddingRow[];
  summary.scanned = weddings.length;
  if (weddings.length === 0) return summary;

  // Batch-load owner emails (không N+1 query)
  const ownerIds = Array.from(
    new Set(weddings.map((w) => w.owner_id).filter((id): id is string => Boolean(id))),
  );
  const { data: users, error: userError } = await client
    .from("users")
    .select("id, email")
    .in("id", ownerIds);
  if (userError) throw userError;

  const emailByOwner = new Map<string, string>();
  for (const u of users ?? []) {
    if (typeof u.email === "string" && u.email.trim()) {
      emailByOwner.set(String(u.id), u.email.trim());
    }
  }

  for (const wedding of weddings) {
    const ownerEmail = emailByOwner.get(wedding.owner_id);
    const expiresMs = wedding.trial_expires_at ? Date.parse(wedding.trial_expires_at) : NaN;
    if (!ownerEmail || !Number.isFinite(expiresMs)) {
      summary.skipped += 1;
      continue;
    }

    const rawContent =
      wedding.content && typeof wedding.content === "object"
        ? (wedding.content as Record<string, unknown>)
        : {};

    const isExpired = expiresMs <= nowMs;
    const kind: "before_1d" | "expired" = isExpired ? "expired" : "before_1d";
    const flagKey =
      kind === "expired" ? "trialExpiredEmailSentAt" : "trialReminder1dSentAt";

    if (typeof rawContent[flagKey] === "string" && rawContent[flagKey]) {
      summary.skipped += 1;
      continue;
    }

    const { subject, html } = buildReminderEmailHtml({
      kind,
      coupleName: extractCoupleName(rawContent),
      weddingId: wedding.id,
    });

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [ownerEmail],
          subject,
          html,
        }),
      });

      if (!res.ok) {
        summary.failed += 1;
        continue;
      }

      const nextContent: Record<string, unknown> = {
        ...rawContent,
        [flagKey]: nowIso,
      };
      await client
        .from("weddings")
        .update({ content: nextContent })
        .eq("id", wedding.id);

      if (kind === "expired") summary.sentAfterExpiry += 1;
      else summary.sentBeforeExpiry += 1;
    } catch {
      summary.failed += 1;
    }
  }

  return summary;
}
