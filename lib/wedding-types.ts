import { z } from "zod";
import {
  CUSTOM_HEX_COLOR_RE,
  isSafeMonogramUrl,
  type WeddingCustomTheme,
} from "./custom-theme.ts";

export type { WeddingCustomTheme };

export type WeddingPlan = "free" | "pro" | "vip";
export type PhotoKind = "banner" | "couple" | "gallery" | "og" | "gift" | "album";
export type PhotoSlot = "hero" | "groom" | "bride" | "og" | "gift-groom" | "gift-bride";
export type TemplateMode = "demo" | "preview" | "live";

export const NAME_MAX_LENGTH = 60;
export const QUOTE_MAX_LENGTH = 200;
export const GIFT_TEXT_MAX_LENGTH = 80;
export const GIFT_ACCOUNT_MAX_LENGTH = 40;
export const EVENT_TITLE_MAX_LENGTH = 120;
export const EVENT_LUNAR_MAX_LENGTH = 60;
export const EVENT_VENUE_MAX_LENGTH = 120;
export const EVENT_ADDRESS_MAX_LENGTH = 300;
export const EVENT_URL_MAX_LENGTH = 2000;

export type WeddingGiftInfo = {
  groomAccountLabel?: string;
  brideAccountLabel?: string;
  brideAccountEnabled?: boolean;
  groomBankName: string;
  groomAccountName: string;
  groomAccountNumber: string;
  brideBankName: string;
  brideAccountName: string;
  brideAccountNumber: string;
};

export type WeddingTimelineItem = {
  id?: string;
  time: string;
  label: string;
};

export type WeddingStoryMilestone = {
  id?: string;
  year?: string;
  title: string;
  content: string;
  imageUrl?: string;
};

export type SharePortalFeatures = {
  /** Quét QR Check-in sảnh tiệc (mặc định true). */
  checkin?: boolean;
  /** 1-Chạm duyệt ảnh Photo Wall & mở màn hình LED (mặc định true). */
  photoWall?: boolean;
  /** Tra cứu danh sách khách & xác nhận tham dự RSVP / số bàn (mặc định true). */
  guests?: boolean;
};

export type WeddingContent = {
  couple: {
    groomName: string;
    brideName: string;
    groomSaintName?: string;
    brideSaintName?: string;
    groomTitle?: string;
    brideTitle?: string;
    groomFullName: string;
    brideFullName: string;
    groomParents: string;
    brideParents: string;
  };
  date: string; // ISO, có +07:00
  quote: string; // lời dẫn ngắn, tối đa 200 ký tự
  shareGuestName?: boolean; // in tên khách trên ảnh OG khi chia sẻ
  showWishesOnCard?: boolean; // hiển thị lời chúc đã duyệt lên thiệp
  wishApprovalMode?: "manual" | "auto"; // duyệt tay / duyệt tự động
  wishDisplayStyle?: "box" | "overlay"; // ô cuối thiệp / overlay trên thiệp
  heroPhotoId: string | null;
  groomPhotoId: string | null;
  bridePhotoId: string | null;
  gift: WeddingGiftInfo;
  dressCode?: string[];
  hideDressCode?: boolean;
  hiddenSections?: string[];
  sectionOrder?: string[];
  hideCouplePhotos?: boolean;
  hostFirst?: "groom" | "bride";
  timeline?: WeddingTimelineItem[];
  story?: WeddingStoryMilestone[];
  castDossier?: {
    groomRole?: string;
    groomQuote?: string;
    brideRole?: string;
    brideQuote?: string;
  };
  musicPreset?:
  | "default"
  | "priority1"
  | "prio2"
  | "classic"
  | "garden"
  | "cheerful"
  | "moonlight"
  | "calm"
  | "beginning"
  | "sweet"
  | "custom";
  musicUrl?: string;
  musicTitle?: string;
  mealMode?: "meat" | "veg" | "both";
  photoApprovalMode?: "manual" | "auto";
  photoModeration?: Record<string, "pending" | "approved" | "hidden">;
  sharePinEnabled?: boolean;
  sharePin?: string;
  /** Phân quyền từng tính năng trong cổng trợ lý /share/[slug] (mặc định bật cả 3). */
  shareFeatures?: SharePortalFeatures;
  /** Link video Pre-wedding (YouTube / TikTok / Vimeo). */
  preWeddingVideoUrl?: string;
  /** Hiển thị nút "Xem Video Pre-wedding" bên dưới Album ảnh (mặc định true khi có link). */
  showPreWeddingVideo?: boolean;
  /** Cho phép khách xác nhận tham dự (RSVP) + số người đi cùng ngay trên link chung /w/[slug] (Standard+). */
  allowPublicRsvp?: boolean;
  /** Gửi email thông báo qua Resend khi có khách xác nhận RSVP. */
  notifyRsvpEmail?: boolean;
  /** Email riêng nhận thông báo RSVP (ưu tiên hơn email tài khoản chủ thiệp, ví dụ email cô dâu/chú rể). */
  notifyRsvpEmailTo?: string;
  /** Tùy chỉnh màu sắc, font chữ, monogram riêng cho cặp đôi. */
  customTheme?: WeddingCustomTheme;
};

export type WeddingEvent = {
  id: string;
  title: string;
  startsAt: string; // ISO (+07:00 hoặc timestamptz từ DB)
  lunarDate: string;
  venueName: string;
  venueAddress: string;
  mapEmbedUrl: string | null;
  mapDirectionsUrl: string | null;
  position: number;
};

export type WeddingPhoto = {
  id: string;
  kind: PhotoKind;
  url: string;
  position: number;
  guestName?: string | null;
  caption?: string | null;
  createdAt?: string | null;
};

export type TemplatePhotoItem = {
  id: string;
  url: string;
  alt: string;
  position: number;
};

export type TemplateData = {
  weddingSlug?: string;
  templateId: string;
  plan: WeddingPlan;
  couple: {
    groomName: string;
    brideName: string;
    groomSaintName?: string;
    brideSaintName?: string;
    groomTitle: string;
    brideTitle: string;
    groomFullName: string;
    brideFullName: string;
    groomParents: string;
    brideParents: string;
    sealLabel: string;
  };
  date: string;
  quote: string;
  photos: {
    heroUrl: string | null;
    heroAlt: string;
    groomUrl: string | null;
    brideUrl: string | null;
    gallery: TemplatePhotoItem[];
  };
  gift: WeddingGiftInfo & {
    groomQrUrl: string | null;
    brideQrUrl: string | null;
  };
  events: WeddingEvent[];
  dressCode?: string[];
  hideDressCode?: boolean;
  hiddenSections?: string[];
  showWishesOnCard?: boolean;
  wishDisplayStyle?: "box" | "overlay";
  sectionOrder?: string[];
  hideCouplePhotos?: boolean;
  hostFirst?: "groom" | "bride";
  timeline: WeddingTimelineItem[];
  story?: WeddingStoryMilestone[];
  castDossier?: {
    groomRole?: string;
    groomQuote?: string;
    brideRole?: string;
    brideQuote?: string;
  };
  mealMode: "meat" | "veg" | "both";
  allowPublicRsvp?: boolean;
  preWeddingVideoUrl?: string | null;
  showPreWeddingVideo?: boolean;
  customTheme?: WeddingCustomTheme;
  music: {
    src: string;
    title: string;
  };
  ui: {
    eyebrow: string;
    heroSubtitle: string;
    invitationNote: string;
    invitePrefix: string;
    defaultGuestName: string;
    tapHint: string;
    eventsEyebrow: string;
    eventsTitle: string;
    directionsButtonLabel: string;
    galleryEyebrow: string;
    galleryTitle: string;
    gallerySubtitle: string;
    countdownEyebrow: string;
    countdownTitle: string;
    countdownFinished: string;
    thankYouHeading: string;
    thankYouTitle: string;
    thankYouBody: string;
    signature: string;
    autoScroll: {
      enabled: boolean;
      speedPxPerSec: number;
      startDelayMs: number;
    };
    seoTitle: string;
    seoDescription: string;
  };
};

const ISO_PLUS_07_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?\+07:00$/;

export function isValidIsoPlus07(value: string): boolean {
  return ISO_PLUS_07_RE.test(value) && !Number.isNaN(Date.parse(value));
}

/**
 * Chuyển các chuỗi ngày/giờ đầu vào phổ biến sang định dạng ISO +07:00.
 * Trả về chuỗi rỗng nếu không phân tích được ngày.
 */
export function toIsoPlus07(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (isValidIsoPlus07(trimmed)) {
    return trimmed;
  }

  const localMatch = trimmed.match(
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/,
  );
  if (localMatch) {
    const candidate = `${localMatch[1]}T${localMatch[2]}:${localMatch[3] ?? "00"}+07:00`;
    return !Number.isNaN(Date.parse(candidate)) ? candidate : "";
  }

  const dateOnlyMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (dateOnlyMatch) {
    const candidate = `${dateOnlyMatch[1]}T10:00:00+07:00`;
    return !Number.isNaN(Date.parse(candidate)) ? candidate : "";
  }

  const parsedMs = Date.parse(trimmed);
  if (!Number.isNaN(parsedMs)) {
    const vnMs = parsedMs + 7 * 60 * 60 * 1000;
    const d = new Date(vnMs);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const hh = String(d.getUTCHours()).padStart(2, "0");
    const mi = String(d.getUTCMinutes()).padStart(2, "0");
    const ss = String(d.getUTCSeconds()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+07:00`;
  }

  return "";
}

/**
 * Tách URL src nếu người dùng dán nguyên thẻ `<iframe src="..."></iframe>`.
 */
export function extractMapEmbedSrc(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/<iframe\b/i.test(trimmed)) {
    const match = trimmed.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
    const extracted = (match?.[1] ?? match?.[2] ?? "").trim();
    return extracted.replace(/&amp;/g, "&");
  }
  return trimmed;
}

export function isValidHttpsUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

const uuidOrNullSchema = z
  .union([z.string().uuid("Mã ảnh không hợp lệ."), z.literal(""), z.null(), z.undefined()])
  .transform((val) => (typeof val === "string" && val.length > 0 ? val : null));

const giftTextFieldSchema = (label: string, maxLength = GIFT_TEXT_MAX_LENGTH) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine(
      (val) => val.length <= maxLength,
      `${label} tối đa ${maxLength} ký tự.`,
    );

export const weddingGiftInputSchema = z.object({
  groomAccountLabel: z.string().trim().max(40).optional(),
  brideAccountLabel: z.string().trim().max(40).optional(),
  brideAccountEnabled: z.boolean().optional(),
  groomBankName: giftTextFieldSchema("Ngân hàng nhà trai"),
  groomAccountName: giftTextFieldSchema("Tên tài khoản nhà trai"),
  groomAccountNumber: giftTextFieldSchema(
    "Số tài khoản nhà trai",
    GIFT_ACCOUNT_MAX_LENGTH,
  ),
  brideBankName: giftTextFieldSchema("Ngân hàng nhà gái"),
  brideAccountName: giftTextFieldSchema("Tên tài khoản nhà gái"),
  brideAccountNumber: giftTextFieldSchema(
    "Số tài khoản nhà gái",
    GIFT_ACCOUNT_MAX_LENGTH,
  ),
});

export const emptyGiftInfo = (): WeddingGiftInfo => ({
  groomAccountLabel: "",
  brideAccountLabel: "",
  brideAccountEnabled: false,
  groomBankName: "",
  groomAccountName: "",
  groomAccountNumber: "",
  brideBankName: "",
  brideAccountName: "",
  brideAccountNumber: "",
});

export const weddingContentInputSchema = z.object({
  couple: z.object({
    groomName: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên chú rể.")
      .max(NAME_MAX_LENGTH, `Tên chú rể tối đa ${NAME_MAX_LENGTH} ký tự.`),
    brideName: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên cô dâu.")
      .max(NAME_MAX_LENGTH, `Tên cô dâu tối đa ${NAME_MAX_LENGTH} ký tự.`),
    groomFullName: z
      .string()
      .trim()
      .max(NAME_MAX_LENGTH, `Họ tên đầy đủ chú rể tối đa ${NAME_MAX_LENGTH} ký tự.`),
    brideFullName: z
      .string()
      .trim()
      .max(NAME_MAX_LENGTH, `Họ tên đầy đủ cô dâu tối đa ${NAME_MAX_LENGTH} ký tự.`),
    groomSaintName: z.string().trim().max(40).optional(),
    brideSaintName: z.string().trim().max(40).optional(),
    groomTitle: z.string().trim().max(40).optional(),
    brideTitle: z.string().trim().max(40).optional(),
    groomParents: z
      .string()
      .trim()
      .max(NAME_MAX_LENGTH, `Tên phụ huynh nhà trai tối đa ${NAME_MAX_LENGTH} ký tự.`),
    brideParents: z
      .string()
      .trim()
      .max(NAME_MAX_LENGTH, `Tên phụ huynh nhà gái tối đa ${NAME_MAX_LENGTH} ký tự.`),
  }),
  date: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn ngày cưới.")
    .refine(
      (val) => isValidIsoPlus07(val),
      "Ngày cưới phải đúng chuẩn ISO kèm múi giờ +07:00 (ví dụ: 2027-03-20T10:00:00+07:00).",
    ),
  quote: z
    .string()
    .trim()
    .max(QUOTE_MAX_LENGTH, `Lời dẫn ngắn tối đa ${QUOTE_MAX_LENGTH} ký tự.`),
  shareGuestName: z.boolean().optional().transform((val) => val ?? false),
  showWishesOnCard: z.boolean().optional().transform((val) => val ?? false),
  wishApprovalMode: z.enum(["manual", "auto"]).optional(),
  wishDisplayStyle: z.enum(["box", "overlay"]).optional(),
  heroPhotoId: uuidOrNullSchema,
  groomPhotoId: uuidOrNullSchema,
  bridePhotoId: uuidOrNullSchema,
  gift: weddingGiftInputSchema.optional().transform((val) => val ?? emptyGiftInfo()),
  dressCode: z.array(z.string().max(40)).max(3).optional(),
  hideDressCode: z.boolean().optional(),
  hiddenSections: z.array(z.string().max(40)).max(20).optional(),
  sectionOrder: z.array(z.string().max(40)).max(20).optional(),
  hideCouplePhotos: z.boolean().optional(),
  hostFirst: z.enum(["groom", "bride"]).optional(),
  musicPreset: z
    .enum([
      "default",
      "priority1",
      "prio2",
      "classic",
      "garden",
      "cheerful",
      "moonlight",
      "calm",
      "beginning",
      "sweet",
      "custom",
    ])
    .optional(),
  musicUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        !val ||
        val.startsWith("/media/weddings/") ||
        isValidHttpsUrl(val),
      "Link nhạc phải bắt đầu bằng https:// hoặc file tải lên hệ thống.",
    )
    .optional(),
  musicTitle: z.string().trim().max(120).optional(),
  mealMode: z.enum(["meat", "veg", "both"]).optional(),
  photoApprovalMode: z.enum(["manual", "auto"]).optional(),
  photoModeration: z.record(z.string(), z.enum(["pending", "approved", "hidden"])).optional(),
  sharePinEnabled: z.boolean().optional(),
  sharePin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Mã PIN phải gồm đúng 4 chữ số.")
    .optional()
    .or(z.literal("")),
  shareFeatures: z
    .object({
      checkin: z.boolean().optional(),
      photoWall: z.boolean().optional(),
      guests: z.boolean().optional(),
    })
    .optional(),
  timeline: z
    .array(
      z.object({
        time: z.string().trim().max(5),
        label: z.string().trim().max(110),
      }),
    )
    .max(6)
    .optional(),
  story: z
    .array(
      z.object({
        id: z.string().optional(),
        year: z.string().trim().max(30).optional(),
        title: z.string().trim().max(120),
        content: z.string().trim().max(1000),
        imageUrl: z
          .string()
          .trim()
          .max(1000)
          .refine(
            (val) =>
              !val ||
              val.startsWith("/media/weddings/") ||
              /^https:\/\//i.test(val),
            "Link ảnh kỷ niệm phải bắt đầu bằng https:// hoặc ảnh tải lên hệ thống.",
          )
          .optional(),
      }),
    )
    .max(10)
    .optional(),
  castDossier: z
    .object({
      groomRole: z.string().trim().max(60).optional(),
      groomQuote: z.string().trim().max(200).optional(),
      brideRole: z.string().trim().max(60).optional(),
      brideQuote: z.string().trim().max(200).optional(),
    })
    .optional(),
  preWeddingVideoUrl: z
    .string()
    .trim()
    .max(500, "Link video tối đa 500 ký tự.")
    .refine(
      (val) => !val || /^https:\/\//i.test(val),
      "Link video phải bắt đầu bằng https://",
    )
    .optional()
    .or(z.literal("")),
  showPreWeddingVideo: z.boolean().optional(),
  allowPublicRsvp: z.boolean().optional(),
  notifyRsvpEmail: z.boolean().optional(),
  notifyRsvpEmailTo: z
    .string()
    .trim()
    .max(160, "Email nhận thông báo tối đa 160 ký tự.")
    .refine(
      (val) =>
        !val ||
        /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']+$/.test(val),
      "Email nhận thông báo RSVP không hợp lệ.",
    )
    .optional()
    .or(z.literal("")),
  customTheme: z
    .object({
      primaryColor: z
        .string()
        .trim()
        .regex(CUSTOM_HEX_COLOR_RE)
        .optional(),
      accentColor: z
        .string()
        .trim()
        .regex(CUSTOM_HEX_COLOR_RE)
        .optional(),
      bgColor: z
        .string()
        .trim()
        .regex(CUSTOM_HEX_COLOR_RE)
        .optional(),
      fontFamily: z.string().trim().max(80).optional(),
      monogramUrl: z
        .string()
        .trim()
        .max(500)
        .refine(
          (val) => isSafeMonogramUrl(val),
          "URL monogram không hợp lệ hoặc không an toàn.",
        )
        .optional(),
    })
    .optional(),
});

export const weddingContentPatchSchema = z.object({
  templateId: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,40}$/, "Mã mẫu thiệp không hợp lệ.")
    .optional(),
  content: weddingContentInputSchema,
});

const optionalHttpsUrlSchema = (label: string) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (typeof val !== "string") return null;
      const extracted = extractMapEmbedSrc(val);
      return extracted.length > 0 ? extracted : null;
    })
    .refine(
      (val) => val === null || val.length <= EVENT_URL_MAX_LENGTH,
      `${label} tối đa ${EVENT_URL_MAX_LENGTH} ký tự.`,
    )
    .refine(
      (val) => val === null || isValidHttpsUrl(val),
      `${label} phải là liên kết bắt đầu bằng https://.`,
    );

export const weddingEventInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên lễ (ví dụ: Lễ Thành Hôn).")
    .max(EVENT_TITLE_MAX_LENGTH, `Tên lễ tối đa ${EVENT_TITLE_MAX_LENGTH} ký tự.`),
  startsAt: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn ngày giờ tổ chức lễ.")
    .refine(
      (val) => isValidIsoPlus07(val),
      "Ngày giờ tổ chức phải đúng chuẩn ISO (+07:00).",
    ),
  lunarDate: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine(
      (val) => val.length <= EVENT_LUNAR_MAX_LENGTH,
      `Ngày âm lịch tối đa ${EVENT_LUNAR_MAX_LENGTH} ký tự.`,
    ),
  venueName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên địa điểm.")
    .max(EVENT_VENUE_MAX_LENGTH, `Tên địa điểm tối đa ${EVENT_VENUE_MAX_LENGTH} ký tự.`),
  venueAddress: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine(
      (val) => val.length <= EVENT_ADDRESS_MAX_LENGTH,
      `Địa chỉ tối đa ${EVENT_ADDRESS_MAX_LENGTH} ký tự.`,
    ),
  mapEmbedUrl: optionalHttpsUrlSchema("Link nhúng Google Maps"),
  mapDirectionsUrl: optionalHttpsUrlSchema("Link chỉ đường Google Maps"),
});

export const reorderPositionsSchema = z
  .array(
    z.object({
      id: z.string().uuid("Mã mục không hợp lệ."),
      position: z.number().int().min(0).max(10000),
    }),
  )
  .min(1, "Danh sách sắp xếp trống.")
  .max(200, "Tối đa 200 mục mỗi lần sắp xếp.");

export const guestEventsInputSchema = z.object({
  eventIds: z
    .array(z.string().uuid("Mã lễ không hợp lệ."))
    .max(100, "Số lễ gán vượt quá giới hạn."),
});
