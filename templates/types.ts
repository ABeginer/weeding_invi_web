import type {
  GuestDiet,
  GuestStatus,
  TemplateData,
  TemplateMode,
  WeddingPlan,
} from "@/lib/types";

export type BaseTemplateId =
  | "basic-1"
  | "vuon-o-liu"
  | "bach-lan-lua-nga"
  | "rang-hong-hoang-hon"
  | "vip-1"
  | "ritual-an-hoi"
  | "ritual-gia-tien"
  | "phuong-loan-gam-do"
  | "thanh-mai-ngoc-lan"
  | "song-hy-v2-do"
  | "song-phung-bich-dao"
  | "to-hong-lua-tham"
  | "vuonkinh-xanh"
  | "anh-dao-phan-tuyet"
  | "yen-chi-mau-don"
  | "nau-toi-gian"
  | "do-truyen-thong"
  | "long-phung"
  | "chu-sa-long-phung"
  | "bich-ngoc-hoang-trieu"
  | "long-phung-ep4"
  | "bach-nguyet"
  | "lam-hoa-vien"
  | "bach-tra-suong-mai"
  | "song-hac-kim-van"
  | "hac-vu-luu-ly"
  | "diem-phan-kim-to"
  | "phi-thuy-dong-duong"
  | "ho-phach-mat-thu"
  | "lam-tu-ngoc-suong"
  | "tu-dang-da-khuc"
  | "huyen-kim-long-phung"
  | "hac-kim-nhat-thuc"
  | "da-yen-pha-le"
  | "mac-lam-kim-tuyen"
  | "do-ruou-vang"
  | "minimal-red"
  | "moc-huong-nang-thu"
  | "flowery-white"
  | "ban-sac-huong-cang"
  | "cuu-long-hy-yen"
  | "da-anh-huong-cang"
  | "hao-quang-huong-cang"
  | "huong-cang-dem-neon"
  | "nhat-ky-mua-yeu"
  | "mot-thoi-de-nho"
  | "sen-ngoc-tram-nam"
  | "tinh-khoi-ban-mai"
  | "phia-sau-anh-nang"
  | "mot-ngay-trong-treo"
  | "the-archive-of-us"
  | "tung-manh-ky-uc"
  | "nhung-ngay-minh-co-nhau"
  | "mua-thuong"
  | "chuyen-bay-tram-nam"
  | "nhat-bao-hy-su"
  | "net-ve-chung-doi"
  | "dau-son-trang-lich"
  | "hoa-net-binh-yen"
  | "hy-sac-son-vang"
  | "anh-sang-thanh-duong"
  | "thien-thanh-hoa-hue"
  | "am-ap-nguyen-duong"
  | "thanh-an-tinh-khoi"
  | "bao-hy-co-dien"
  | "chateau-jardin-ivory"
  | "hoai-niem-song-hy"
  | "hy-su-nha-meo"
  | "meo-cam-ruoc-dau"
  | "noc-nha-munchkin"
  | "meo-muop-xom-nho"
  | "nga-xanh-va-ragdoll"
  | "bengal-va-tai-cup"
  | "vuon-chanh-amalfi"
  | "co-do-co-phuc"
  | "vuon-tra-anh-dao"
  | "hop-dong-tron-doi"
  | "wedding-init"
  | "thiep-hong-tulip";

export type TemplateId =
  | BaseTemplateId
  | `${BaseTemplateId}-v2`
  | `${BaseTemplateId}-v3`
  | `${BaseTemplateId}-v4`;

export type TemplateRenderMode = TemplateMode;

export type TemplateCategory =
  | "traditional"
  | "romantic"
  | "minimal"
  | "hongkong"
  | "k-minimalist"
  | "scrapbook"
  | "editorial-print"
  | "minimal-typo"
  | "catholic"
  | "cute-cat";
export type TemplateColorGroup =
  | "red"
  | "pink"
  | "green"
  | "blue-purple"
  | "neutral"
  | "black-gold";

export interface WeddingTemplateMeta {
  id: TemplateId;
  name: string;
  subtitle: string;
  description: string;
  plan: WeddingPlan;
  coverImage: string;
  defaultMusic: {
    src: string;
    title: string;
  };
  hasAdvancedEffects: boolean;
  isPlaceholder?: boolean;
  /**
   * Mẫu thiết kế độc quyền riêng cho 1 cặp đôi (Bespoke).
   * Khi true: ẩn khỏi bộ sưu tập công khai, /thiep-cuoi, /tao-thiep, /mau/[id] và sitemap.xml;
   * chỉ render khi weddings.template_id trỏ đích danh tới id này.
   */
  isPrivate?: boolean;
  accentSwatch: string;
  tone: "bright" | "neutral" | "dark";
  category?: TemplateCategory;
  color?: TemplateColorGroup;
  ritualKey?: "an-hoi" | "gia-tien" | "vu-quy";
  ritualLabel?: string;
  styleTags?: string[];
  /** Ảnh xem trước tỉ lệ 9:16 (tùy chọn, mặc định /templates/<id>/preview.webp). */
  previewImage?: string;
  /** Ảnh snapshot dài để cuộn trong popup (mặc định /templates/<id>/snapshot.webp). */
  snapshotImage?: string;
  /** Trang xem thử; mặc định /mau/<id> cho mẫu đã triển khai. */
  demoUrl?: string;
  /** Mã tính năng bổ sung, tra trong config/template-features.ts. */
  extraFeatureIds?: string[];
}

export interface WeddingTemplateProps {
  data: TemplateData;
  mode: TemplateRenderMode;
  contained?: boolean;
  viewport?: "phone" | "desktop";
  isOpened?: boolean;
  onOpenedChange?: (opened: boolean) => void;
  externalMusicControl?: boolean;
  isMusicPlaying?: boolean;
  onToggleMusic?: () => void;
  inviteSlug?: string;
  weddingSlug?: string;
  invitationMode?: "personal" | "public";
  guestName?: string | null;
  initialStatus?: GuestStatus;
  initialPlusOnes?: number;
  initialDiet?: GuestDiet | null;
  initialSongRequest?: string | null;
  initialRideNeeded?: boolean;
}
