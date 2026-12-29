import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import type {
  TemplateData,
  WeddingContent,
  WeddingEvent,
  WeddingPhoto,
  WeddingPlan,
} from "@/lib/types";
import { toTemplateData } from "@/lib/wedding-data";
import { getTemplateMeta } from "@/templates/registry";
import type { TemplateId } from "@/templates/types";

const DEMO_EVENTS: WeddingEvent[] = [
  {
    id: "demo-event-1",
    title: "Lễ Thành Hôn",
    startsAt: "2027-03-20T10:00:00+07:00",
    lunarDate: "13 tháng 02 năm Đinh Mùi",
    venueName: "Gem Center — Sảnh Saltus (Tầng 3)",
    venueAddress: "08 Nguyễn Bỉnh Khiêm, Đa Kao, Quận 1, TP. Hồ Chí Minh",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=08+Nguyen+Binh+Khiem+Quan+1+Ho+Chi+Minh",
    position: 0,
  },
  {
    id: "demo-event-2",
    title: "Tiệc Mừng Cưới",
    startsAt: "2027-03-20T18:00:00+07:00",
    lunarDate: "13 tháng 02 năm Đinh Mùi",
    venueName: "Gem Center — Sảnh Pollux Ballroom",
    venueAddress: "08 Nguyễn Bỉnh Khiêm, Đa Kao, Quận 1, TP. Hồ Chí Minh",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=08+Nguyen+Binh+Khiem+Quan+1+Ho+Chi+Minh",
    position: 1,
  },
];

const SEN_NGOC_EVENTS: WeddingEvent[] = [
  {
    id: "sn-event-1",
    title: "Lễ Thành Hôn",
    startsAt: "2027-07-15T09:30:00+07:00",
    lunarDate: "12 tháng 06 năm Đinh Mùi",
    venueName: "Hôn lễ được cử hành tại",
    venueAddress: "Tư Gia Nhà Trai",
    mapEmbedUrl: null,
    mapDirectionsUrl: "https://www.google.com/maps/search/?api=1&query=Tu+Gia+Nha+Trai",
    position: 0,
  },
  {
    id: "sn-event-2",
    title: "Lễ Vu Quy",
    startsAt: "2027-07-15T09:30:00+07:00",
    lunarDate: "12 tháng 06 năm Đinh Mùi",
    venueName: "Hôn lễ được cử hành tại",
    venueAddress: "Tư Gia Nhà Gái",
    mapEmbedUrl: null,
    mapDirectionsUrl: "https://www.google.com/maps/search/?api=1&query=Tu+Gia+Nha+Gai",
    position: 1,
  },
];

const CATHOLIC_DEMO_EVENTS: WeddingEvent[] = [
  {
    id: "cath-event-1",
    title: "Thánh Lễ",
    startsAt: "2027-05-15T09:00:00+07:00",
    lunarDate: "09 tháng 04 năm Đinh Mùi",
    venueName: "Giáo Xứ Tân Định — Thánh Đường Chính",
    venueAddress: "289 Hai Bà Trưng, Phường 8, Quận 3, TP. Hồ Chí Minh",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=Nha+Tho+Tan+Dinh+289+Hai+Ba+Trung+Quan+3",
    position: 0,
  },
  {
    id: "cath-event-2",
    title: "Tiệc Mừng Cưới",
    startsAt: "2027-05-15T18:00:00+07:00",
    lunarDate: "09 tháng 04 năm Đinh Mùi",
    venueName: "Trung tâm Hội nghị White Palace — Sảnh Alabaster",
    venueAddress: "194 Hoàng Văn Thụ, Phường 9, Quận Phú Nhuận, TP. Hồ Chí Minh",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=194+Hoang+Van+Thu+Phu+Nhuan+Ho+Chi+Minh",
    position: 1,
  },
];

const AVIATION_DEMO_EVENTS: WeddingEvent[] = [
  {
    id: "avi-event-1",
    title: "Lễ Thành Hôn (Hà Nội)",
    startsAt: "2027-06-12T10:30:00+07:00",
    lunarDate: "08 tháng 05 năm Đinh Mùi",
    venueName: "Khách sạn Metropole — Sảnh Thăng Long",
    venueAddress: "15 Ngô Quyền, Hoàn Kiếm, Hà Nội",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=15+Ngo+Quyen+Hoan+Kiem+Ha+Noi",
    position: 0,
  },
  {
    id: "avi-event-2",
    title: "Tiệc Báo Hỷ Đoàn Viên (TP.HCM)",
    startsAt: "2027-06-19T18:00:00+07:00",
    lunarDate: "15 tháng 05 năm Đinh Mùi",
    venueName: "Park Hyatt Saigon — Ballroom",
    venueAddress: "02 Công Trường Lam Sơn, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=Park+Hyatt+Saigon+Quan+1",
    position: 1,
  },
];

const CRIMSON_DEMO_EVENTS: WeddingEvent[] = [
  {
    id: "crim-event-1",
    title: "Lễ Vu Quy (Nhà Gái)",
    startsAt: "2027-04-24T09:00:00+07:00",
    lunarDate: "18 tháng 03 năm Đinh Mùi",
    venueName: "Tư Gia Nhà Gái",
    venueAddress: "68 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=68+Tran+Hung+Dao+Hoan+Kiem+Ha+Noi",
    position: 0,
  },
  {
    id: "crim-event-2",
    title: "Lễ Thành Hôn & Tiệc Mừng",
    startsAt: "2027-04-24T17:30:00+07:00",
    lunarDate: "18 tháng 03 năm Đinh Mùi",
    venueName: "Trung tâm Tiệc Cưới Hoàng Gia — Sảnh Kim Cương",
    venueAddress: "120 Lê Duẩn, Hải Châu, Đà Nẵng",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=120+Le+Duan+Hai+Chau+Da+Nang",
    position: 1,
  },
];

const CATHOLIC_TEMPLATE_IDS = new Set([
  "anh-sang-thanh-duong",
  "thien-thanh-hoa-hue",
  "am-ap-nguyen-duong",
  "thanh-an-tinh-khoi",
]);

const BAO_HY_CO_DIEN_EVENTS: WeddingEvent[] = [
  {
    id: "bhcd-event-1",
    title: "Tiệc Báo Hỷ",
    startsAt: "2027-01-02T18:00:00+07:00",
    lunarDate: "25 tháng 11 năm Bính Ngọ",
    venueName: "Trung Tâm Hội Nghị Tiệc Cưới — AROMA CENTER",
    venueAddress: "119 Hoàng Hoa Thám, Phường Vũng Tàu, TP. Hồ Chí Minh",
    mapEmbedUrl: null,
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=119+Hoang+Hoa+Tham+Vung+Tau",
    position: 0,
  },
];

const PURE_TYPO_NO_ALBUM_IDS = new Set([
  "dau-son-trang-lich",
  "hoa-net-binh-yen",
  "hy-sac-son-vang",
  "thanh-an-tinh-khoi",
  "bao-hy-co-dien",
]);

const HONGKONG_GALLERY_PHOTOS: WeddingPhoto[] = [
  { id: "demo-gal-hk-1", kind: "gallery", url: "/demo/hongkong/04_album_mercedes_couple.webp", position: 0 },
  { id: "demo-gal-hk-2", kind: "gallery", url: "/demo/hongkong/05_album_hotel_corridor.webp", position: 1 },
  { id: "demo-gal-hk-3", kind: "gallery", url: "/demo/hongkong/06_album_crimson_lounge_toast.webp", position: 2 },
  { id: "demo-gal-hk-4", kind: "gallery", url: "/demo/hongkong/07_album_neon_street_walk.webp", position: 3 },
  { id: "demo-gal-hk-5", kind: "gallery", url: "/demo/hongkong/08_album_rain_umbrella_closeup.webp", position: 4 },
];

const SEN_NGOC_GALLERY_PHOTOS: WeddingPhoto[] = [
  { id: "demo-gal-sn-1", kind: "gallery", url: "/demo/sen-ngoc-tram-nam/04_album_1.webp", position: 0 },
  { id: "demo-gal-sn-2", kind: "gallery", url: "/demo/sen-ngoc-tram-nam/05_album_2.webp", position: 1 },
  { id: "demo-gal-sn-3", kind: "gallery", url: "/demo/sen-ngoc-tram-nam/06_album_3.webp", position: 2 },
  { id: "demo-gal-sn-4", kind: "gallery", url: "/demo/sen-ngoc-tram-nam/07_album_4.webp", position: 3 },
  { id: "demo-gal-sn-5", kind: "gallery", url: "/demo/sen-ngoc-tram-nam/08_album_5.webp", position: 4 },
];

const HONGKONG_PORTRAITS: WeddingPhoto[] = [
  { id: "demo-groom", kind: "couple", url: "/demo/hongkong/02_groom_solo_mercedes.webp", position: 0 },
  { id: "demo-bride", kind: "couple", url: "/demo/hongkong/03_bride_solo_neon_lounge.webp", position: 1 },
];

const SEN_NGOC_PORTRAITS: WeddingPhoto[] = [
  { id: "demo-groom", kind: "couple", url: "/demo/sen-ngoc-tram-nam/02_groom.webp", position: 0 },
  { id: "demo-bride", kind: "couple", url: "/demo/sen-ngoc-tram-nam/03_bride.webp", position: 1 },
];

interface DemoPhotoSet {
  heroUrl: string;
  portraits: WeddingPhoto[];
  gallery: WeddingPhoto[];
}

const DEMO_ASSET_VER = "20261130-v3";

function buildFolderPhotoSet(
  folder: string,
  albumCount: number,
  heroFile = "01_hero.webp",
): DemoPhotoSet {
  return {
    heroUrl: `/demo/${folder}/${heroFile}?v=${DEMO_ASSET_VER}`,
    portraits: [
      { id: "demo-groom", kind: "couple", url: `/demo/${folder}/02_groom.webp?v=${DEMO_ASSET_VER}`, position: 0 },
      { id: "demo-bride", kind: "couple", url: `/demo/${folder}/03_bride.webp?v=${DEMO_ASSET_VER}`, position: 1 },
    ],
    gallery: Array.from({ length: albumCount }, (_, index) => ({
      id: `demo-gal-${folder}-${index + 1}`,
      kind: "gallery" as const,
      url: `/demo/${folder}/0${index + 4}_album_${index + 1}.webp?v=${DEMO_ASSET_VER}`,
      position: index,
    })),
  };
}

const STANDARD_PHOTO_SETS: Record<string, DemoPhotoSet> = {
  "tinh-khoi-ban-mai": buildFolderPhotoSet("tinh-khoi-ban-mai", 5),
  "phia-sau-anh-nang": buildFolderPhotoSet("phia-sau-anh-nang", 5),
  "mot-ngay-trong-treo": buildFolderPhotoSet("mot-ngay-trong-treo", 5),
  "the-archive-of-us": buildFolderPhotoSet("the-archive-of-us", 5),
  "tung-manh-ky-uc": buildFolderPhotoSet("tung-manh-ky-uc", 5),
  "nhung-ngay-minh-co-nhau": buildFolderPhotoSet("nhung-ngay-minh-co-nhau", 5),
  "mua-thuong": buildFolderPhotoSet("mua-thuong", 5),
  "mot-thoi-de-nho": buildFolderPhotoSet("mot-thoi-de-nho", 5),
  "nhat-ky-mua-yeu": buildFolderPhotoSet("nhat-ky-mua-yeu", 5),
  "ho-phach-mat-thu": buildFolderPhotoSet("ho-phach-mat-thu", 5),
  "hac-vu-luu-ly": buildFolderPhotoSet("hac-vu-luu-ly", 5),
  "chuyen-bay-tram-nam": buildFolderPhotoSet("aviation-trip", 5),
  "nhat-bao-hy-su": buildFolderPhotoSet("editorial-press", 5),
  "net-ve-chung-doi": buildFolderPhotoSet("pastel-chibi", 5),
  "dau-son-trang-lich": buildFolderPhotoSet("minimal-studio", 5),
  "hoa-net-binh-yen": buildFolderPhotoSet("minimal-studio", 5),
  "hy-sac-son-vang": buildFolderPhotoSet("crimson-gold", 5),
  "anh-sang-thanh-duong": buildFolderPhotoSet("catholic-cathedral", 5),
  "thien-thanh-hoa-hue": buildFolderPhotoSet("catholic-minimal", 5),
  "am-ap-nguyen-duong": buildFolderPhotoSet("catholic-cathedral", 5),
  "thanh-an-tinh-khoi": buildFolderPhotoSet("catholic-minimal", 5),
  "chateau-jardin-ivory": buildFolderPhotoSet("vuon-o-liu", 4),
  "hoai-niem-song-hy": buildFolderPhotoSet("crimson-gold", 5),
  "hy-su-nha-meo": { heroUrl: "", portraits: [], gallery: [] },
  "meo-cam-ruoc-dau": { heroUrl: "", portraits: [], gallery: [] },
  "noc-nha-munchkin": { heroUrl: "", portraits: [], gallery: [] },
  "meo-muop-xom-nho": { heroUrl: "", portraits: [], gallery: [] },
  "nga-xanh-va-ragdoll": { heroUrl: "", portraits: [], gallery: [] },
  "bengal-va-tai-cup": { heroUrl: "", portraits: [], gallery: [] },
  "vuon-chanh-amalfi": { heroUrl: "", portraits: [], gallery: [] },
  "hop-dong-tron-doi": buildFolderPhotoSet("minimal-studio", 5),
  "wedding-init": buildFolderPhotoSet("the-archive-of-us", 5),
  "thiep-hong-tulip": buildFolderPhotoSet("tinh-khoi-ban-mai", 5),
  "co-do-co-phuc": { heroUrl: "", portraits: [], gallery: [] },
  "vuon-tra-anh-dao": { heroUrl: "", portraits: [], gallery: [] },
};

const FREE_PHOTO_SETS: Record<string, DemoPhotoSet> = {
  // Lô 1 — Traditional / Áo Dài / Đỏ Son
  "chu-sa-long-phung": buildFolderPhotoSet("chu-sa-long-phung", 4),
  "song-hy-v2-do": buildFolderPhotoSet("song-hy-v2-do", 4),
  "bich-ngoc-hoang-trieu": buildFolderPhotoSet("bich-ngoc-hoang-trieu", 4),
  "song-phung-bich-dao": buildFolderPhotoSet("song-phung-bich-dao", 4),
  "do-truyen-thong": buildFolderPhotoSet("do-truyen-thong", 4),
  "long-phung": buildFolderPhotoSet("long-phung", 4),
  "to-hong-lua-tham": buildFolderPhotoSet("to-hong-lua-tham", 4),
  "song-hac-kim-van": buildFolderPhotoSet("song-hac-kim-van", 4),
  "phuong-loan-gam-do": buildFolderPhotoSet("phuong-loan-gam-do", 4),
  "long-phung-ep4": buildFolderPhotoSet("long-phung-ep4", 4),
  // Lô 2 — Dạ tiệc Đêm / Đỏ Luxury / Kim Tuyến / Pha Lê
  "do-ruou-vang": buildFolderPhotoSet("do-ruou-vang", 4),
  "huyen-kim-long-phung": buildFolderPhotoSet("huyen-kim-long-phung", 4),
  "hac-kim-nhat-thuc": buildFolderPhotoSet("hac-kim-nhat-thuc", 4),
  "yen-chi-mau-don": buildFolderPhotoSet("yen-chi-mau-don", 4),
  "minimal-red": buildFolderPhotoSet("minimal-red", 4),
  "tu-dang-da-khuc": buildFolderPhotoSet("tu-dang-da-khuc", 4),
  "mac-lam-kim-tuyen": buildFolderPhotoSet("mac-lam-kim-tuyen", 4),
  "da-yen-pha-le": buildFolderPhotoSet("da-yen-pha-le", 4),
  "vuonkinh-xanh": buildFolderPhotoSet("vuonkinh-xanh", 4),
  // Lô 3 — Trắng / Ngà / Pastel / Hoa Sân Vườn
  "bach-lan-lua-nga": buildFolderPhotoSet("bach-lan-lua-nga", 4),
  "bach-tra-suong-mai": buildFolderPhotoSet("bach-tra-suong-mai", 4),
  "anh-dao-phan-tuyet": buildFolderPhotoSet("anh-dao-phan-tuyet", 4),
  "rang-hong-hoang-hon": buildFolderPhotoSet("rang-hong-hoang-hon", 4),
  "thanh-mai-ngoc-lan": buildFolderPhotoSet("thanh-mai-ngoc-lan", 4),
  "flowery-white": buildFolderPhotoSet("flowery-white", 4),
  "bach-nguyet": buildFolderPhotoSet("bach-nguyet", 4),
  "lam-hoa-vien": buildFolderPhotoSet("lam-hoa-vien", 4),
  "lam-tu-ngoc-suong": buildFolderPhotoSet("lam-tu-ngoc-suong", 4),
  "diem-phan-kim-to": buildFolderPhotoSet("diem-phan-kim-to", 4),
  // Lô 4 — Tối giản / Mộc / Đông Dương
  "phi-thuy-dong-duong": buildFolderPhotoSet("phi-thuy-dong-duong", 4),
  "moc-huong-nang-thu": buildFolderPhotoSet("moc-huong-nang-thu", 4),
  "vuon-o-liu": buildFolderPhotoSet("vuon-o-liu", 4),
  "nau-toi-gian": buildFolderPhotoSet("nau-toi-gian", 4),
};

function resolveDemoPhotoSet(
  resolvedKey: string,
  isHongKong: boolean,
  isSenNgoc: boolean,
): DemoPhotoSet {
  if (isHongKong) {
    return {
      heroUrl: "/demo/hongkong/01_hero_neon_street.webp",
      portraits: HONGKONG_PORTRAITS,
      gallery: HONGKONG_GALLERY_PHOTOS,
    };
  }
  if (isSenNgoc) {
    return {
      heroUrl: "/demo/sen-ngoc-tram-nam/01_main.webp",
      portraits: SEN_NGOC_PORTRAITS,
      gallery: SEN_NGOC_GALLERY_PHOTOS,
    };
  }
  const baseKey = resolvedKey.replace(/-v[234]$/, "");
  if (STANDARD_PHOTO_SETS[baseKey]) return STANDARD_PHOTO_SETS[baseKey];
  if (FREE_PHOTO_SETS[baseKey]) return FREE_PHOTO_SETS[baseKey];
  if (baseKey === "ritual-an-hoi" || baseKey === "ritual-gia-tien") {
    return FREE_PHOTO_SETS["long-phung"];
  }
  return FREE_PHOTO_SETS["vuon-o-liu"];
}

const DEMO_GIFT_QR_PHOTOS: WeddingPhoto[] = [
  { id: "demo-gift-groom", kind: "gift", url: "/images/gift-qr.png", position: 0 },
  { id: "demo-gift-bride", kind: "gift", url: "/images/gift-qr.png", position: 1 },
];

interface DemoPreset {
  plan: WeddingPlan;
  content: WeddingContent;
  heroUrl: string;
  eyebrow: string;
  heroSubtitle: string;
  defaultGuestName: string;
  thankYouBody: string;
}

const DEMO_PRESETS: Record<string, DemoPreset> = {
  "vuon-o-liu": {
    plan: "free",
    heroUrl: "/photos/hero2.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Hân hạnh đón tiếp trong ngày chung đôi",
    defaultGuestName: "Bạn Thanh Mai",
    thankYouBody:
      "Cảm ơn sự yêu thương, hiện diện và chúc phúc của bạn dành cho Minh Khôi & Thảo Nguyên.",
    content: {
      couple: {
        groomName: "Minh Khôi",
        brideName: "Thảo Nguyên",
        groomFullName: "Nguyễn Minh Khôi",
        brideFullName: "Trần Thảo Nguyên",
        groomParents: "Ông Nguyễn Quốc Bảo & Bà Lê Thu Hà",
        brideParents: "Ông Trần Hải Đăng & Bà Phạm Thanh Xuân",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Giữa muôn ngàn ngã rẽ của cuộc đời, điều bình yên nhất là hai ta chọn đi cùng nhau tới suốt chặng đường sau.",
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "",
        groomAccountName: "",
        groomAccountNumber: "",
        brideBankName: "",
        brideAccountName: "",
        brideAccountNumber: "",
      },
    },
  },
  "bach-lan-lua-nga": {
    plan: "free",
    heroUrl: "/photos/1.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Hân hạnh đón tiếp trong ngày chung đôi",
    defaultGuestName: "Quý Khách Quý Mến",
    thankYouBody:
      "Cảm ơn Quý khách đã dành thời gian sẻ chia niềm vui cùng chúng tôi.",
    content: {
      couple: {
        groomName: "Gia Huy",
        brideName: "Ngọc Hân",
        groomFullName: "Lê Gia Huy",
        brideFullName: "Đoàn Ngọc Hân",
        groomParents: "Ông Lê Quang Minh & Bà Vũ Thu Thủy",
        brideParents: "Ông Đoàn Hữu Nghĩa & Bà Trần Bích Ngọc",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Hạnh phúc không nằm ở những điều lớn lao, mà ở từng buổi sáng bình yên khi có nhau.",
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "",
        groomAccountName: "",
        groomAccountNumber: "",
        brideBankName: "",
        brideAccountName: "",
        brideAccountNumber: "",
      },
    },
  },
  "rang-hong-hoang-hon": {
    plan: "free",
    heroUrl: "/photos/3.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Dưới ráng chiều dịu ngọt, mình chung một mái nhà",
    defaultGuestName: "Chị Minh Châu",
    thankYouBody:
      "Sự hiện diện và nụ cười của bạn là món quà trân quý nhất với chúng mình.",
    content: {
      couple: {
        groomName: "Hoàng Việt",
        brideName: "Khánh Linh",
        groomFullName: "Phạm Hoàng Việt",
        brideFullName: "Vũ Khánh Linh",
        groomParents: "Ông Phạm Đình Trung & Bà Đỗ Minh Phương",
        brideParents: "Ông Vũ Mạnh Hùng & Bà Hoàng Lan Chi",
      },
      date: "2027-03-20T17:30:00+07:00",
      quote:
        "Dưới ráng chiều dịu ngọt, chúng ta nắm tay nhau viết tiếp câu chuyện tình yêu bền lâu.",
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "",
        groomAccountName: "",
        groomAccountNumber: "",
        brideBankName: "",
        brideAccountName: "",
        brideAccountNumber: "",
      },
    },
  },
  "long-phung": {
    plan: "free",
    heroUrl: "/photos/long-phung-hero.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Hân hạnh đón tiếp trong ngày chung đôi",
    defaultGuestName: "Quý Khách Quý Mến",
    thankYouBody:
      "Cảm ơn sự yêu thương, hiện diện và chúc phúc của bạn dành cho Hoài Nam & Ngọc Linh.",
    content: {
      couple: {
        groomName: "Hoài Nam",
        brideName: "Ngọc Linh",
        groomFullName: "Phan Hoài Nam",
        brideFullName: "Lê Ngọc Linh",
        groomParents: "Ông Phan Đình Trọng & Bà Lê Thị Mai",
        brideParents: "Ông Lê Văn Hùng & Bà Trần Thị Cúc",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Rồng chầu phượng múa kết duyên lành, trăm năm gắn bó nghĩa tình sắt son.",
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "",
        groomAccountName: "",
        groomAccountNumber: "",
        brideBankName: "",
        brideAccountName: "",
        brideAccountNumber: "",
      },
    },
  },
  "sen-ngoc-tram-nam": {
    plan: "pro",
    heroUrl: "/demo/sen-ngoc-tram-nam/01_main.webp",
    eyebrow: "Ngày Chung Đôi",
    heroSubtitle: "Hân hạnh đón tiếp trong ngày chung đôi",
    defaultGuestName: "Anh Ngọ & Chị Dần",
    thankYouBody:
      "Chân thành cám ơn sự yêu thương và hiện diện của Quý vị.",
    content: {
      couple: {
        groomName: "Bá Long",
        brideName: "Thúy Vy",
        groomFullName: "Nguyễn Bá Long",
        brideFullName: "Đinh Thúy Vy",
        groomParents: "Ông Nguyễn Minh Khôi\nBà Phạm Ngọc Lan\n128 Điện Biên Phủ, Bình Thạnh, TP. HCM",
        brideParents: "Ông Đinh Quốc Bảo\nBà Lê Thị Thanh Hà\n50 Đinh Tiên Hoàng, Hoàn Kiếm, Hà Nội",
      },
      date: "2027-07-15T09:30:00+07:00",
      quote:
        "Đến tham dự buổi tiệc thân mật chung vui cùng gia đình chúng tôi",
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "NGUYEN BA LONG",
        groomAccountNumber: "1029384756",
        brideBankName: "Techcombank",
        brideAccountName: "DINH THUY VY",
        brideAccountNumber: "1902837465",
      },
    },
  },
  "tinh-khoi-ban-mai": {
    plan: "pro",
    heroUrl: "/photos/2.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Hân hạnh đón tiếp trong ngày chung đôi",
    defaultGuestName: "Bạn Thanh Mai",
    thankYouBody:
      "Cảm ơn sự yêu thương, hiện diện và chúc phúc của bạn dành cho Hoàng Minh & Khánh An.",
    content: {
      couple: {
        groomName: "Hoàng Minh",
        brideName: "Khánh An",
        groomFullName: "Nguyễn Hoàng Minh",
        brideFullName: "Trần Khánh An",
        groomParents: "Ông Nguyễn Quang Huy & Bà Lê Ngọc Mai",
        brideParents: "Ông Trần Minh Đức & Bà Phạm Thu Thủy",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Giữa nhịp sống vội vã, bình yên nhất là có một người cùng ta đón nắng ban mai mỗi sớm.",
      dressCode: ["#FAF9F6", "#C5B69C", "#6E7B68"],
      story: [
        {
          year: "2022",
          title: "Lần đầu gặp gỡ",
          content:
            "Buổi sáng dịu nắng bên khung cửa kính, cuộc trò chuyện tình cờ mở ra những ngày tháng bình yên bên nhau.",
        },
        {
          year: "2024",
          title: "Những mùa đi qua",
          content:
            "Cùng nhau bước qua từng góc phố quen, học cách lắng nghe và trân trọng những điều giản dị nhất.",
        },
        {
          year: "2027",
          title: "Chung một mái nhà",
          content:
            "Nắm tay nhau bước sang chương mới, trân trọng đón chào người thân yêu đến chung vui trong ngày trọng đại.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "NGUYEN HOANG MINH",
        groomAccountNumber: "1029384756",
        brideBankName: "Techcombank",
        brideAccountName: "TRAN KHANH AN",
        brideAccountNumber: "1902837465",
      },
    },
  },
  "phia-sau-anh-nang": {
    plan: "pro",
    heroUrl: "/photos/2.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Giữa hàng triệu khoảnh khắc, chúng mình đã chọn cùng nhau đi hết những ngày tháng sau này.",
    defaultGuestName: "Bạn Minh Anh",
    thankYouBody:
      "Giữa hàng triệu khoảnh khắc, chúng mình đã chọn cùng nhau đi hết những ngày tháng sau này.",
    content: {
      couple: {
        groomName: "Minh Quân",
        brideName: "Thảo Vy",
        groomFullName: "Lê Minh Quân",
        brideFullName: "Nguyễn Thảo Vy",
        groomParents: "Ông Lê Đức Hải & Bà Vũ Ngọc Lan",
        brideParents: "Ông Nguyễn Quốc Dũng & Bà Trần Thu Hương",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Giữa hàng triệu khoảnh khắc, chúng mình đã chọn cùng nhau đi hết những ngày tháng sau này.",
      dressCode: ["#F6F5F0", "#D8D5CD", "#92998A", "#A99A87"],
      story: [
        {
          year: "2021",
          title: "Ngày chúng mình gặp nhau",
          content:
            "Chiều nắng nhạt qua khung cửa kính quán cà phê nhỏ, câu chuyện đầu tiên kéo dài tới tận khi phố lên đèn.",
        },
        {
          year: "2024",
          title: "Những chuyến đi cùng nhau",
          content:
            "Từ những cung đường đầy gió đến góc phố quen ngày mưa, chỉ cần đi cạnh nhau thì nơi đâu cũng thành nhà.",
        },
        {
          year: "2027",
          title: "Lời hẹn của hai đứa",
          content:
            "Trân trọng đón chờ sự hiện diện của người thân và bạn bè trong ngày nắng đẹp nhất của chúng mình.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "LE MINH QUAN",
        groomAccountNumber: "1038472910",
        brideBankName: "MB Bank",
        brideAccountName: "NGUYEN THAO VY",
        brideAccountNumber: "0918273645",
      },
    },
  },
  "mot-ngay-trong-treo": {
    plan: "pro",
    heroUrl: "/photos/2.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Một ngày bình thường trở thành ngày đặc biệt, vì từ hôm nay chúng mình có nhau.",
    defaultGuestName: "Bạn Bảo Ngọc",
    thankYouBody:
      "Một ngày bình thường trở thành ngày đặc biệt, vì từ hôm nay chúng mình có nhau.",
    content: {
      couple: {
        groomName: "Gia Bảo",
        brideName: "Minh Thư",
        groomFullName: "Trần Gia Bảo",
        brideFullName: "Phạm Minh Thư",
        groomParents: "Ông Trần Hữu Phước & Bà Đỗ Thị Hạnh",
        brideParents: "Ông Phạm Anh Tuấn & Bà Lê Thanh Xuân",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Một ngày bình thường trở thành ngày đặc biệt, vì từ hôm nay chúng mình có nhau.",
      dressCode: ["#F8F7F2", "#EFEBE2", "#C9B99F", "#929782", "#514B43"],
      story: [
        {
          year: "2022",
          title: "Ngày đầu gặp gỡ",
          content:
            "Buổi sáng nhẹ gió dưới tán cây xanh, nụ cười đầu tiên khiến cả ngày bỗng dưng trong trẻo lạ thường.",
        },
        {
          year: "2024",
          title: "Những ngày bên nhau",
          content:
            "Tích góp từng bức ảnh photobooth nhỏ, từng tấm bưu thiếp viết vội nhưng chứa trọn vẹn chân thành.",
        },
        {
          year: "2027",
          title: "Lời hẹn trăm năm",
          content:
            "Cùng nhau mở trang thư mới dưới ánh nắng dịu, hân hạnh mời bạn đến chung vui trong ngày đáng nhớ.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Techcombank",
        groomAccountName: "TRAN GIA BAO",
        groomAccountNumber: "1903482716",
        brideBankName: "Vietcombank",
        brideAccountName: "PHAM MINH THU",
        brideAccountNumber: "1029485732",
      },
    },
  },
  "the-archive-of-us": {
    plan: "pro",
    heroUrl: "/photos/2.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Chúng mình đã cùng nhau lưu giữ rất nhiều khoảnh khắc, và mong đón bạn trong kỷ niệm tiếp theo.",
    defaultGuestName: "Bạn Hải My",
    thankYouBody:
      "Cảm ơn bạn đã trở thành một phần trong câu chuyện của chúng mình.",
    content: {
      couple: {
        groomName: "Thanh Tùng",
        brideName: "Ngọc Diệp",
        groomFullName: "Nguyễn Thanh Tùng",
        brideFullName: "Lê Ngọc Diệp",
        groomParents: "Ông Nguyễn Minh Khang & Bà Trần Bích Ngọc",
        brideParents: "Ông Lê Hoàng Sơn & Bà Đỗ Thị Thu Hà",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Chúng mình đã cùng nhau lưu giữ rất nhiều khoảnh khắc. Và hôm nay, muốn mời bạn trở thành một phần trong kỷ niệm đẹp nhất tiếp theo.",
      dressCode: ["#F2EFE7", "#CBBBA5", "#887765", "#929487", "#895E5A"],
      story: [
        {
          year: "2020",
          title: "Lần đầu gặp nhau",
          content:
            "Buổi chiều muộn tại góc phòng triển lãm nhỏ, hai tấm vé trùng giờ xem mở đầu cho cuộc trò chuyện kéo dài mãi.",
        },
        {
          year: "2022",
          title: "Ngày bắt đầu",
          content:
            "Lá thư tay gấp đôi vẫn còn nguyên nếp giấy từ buổi tối mưa nhẹ, đánh dấu ngày hai đứa chính thức gọi tên nhau.",
        },
        {
          year: "2024",
          title: "Những chuyến đi",
          content:
            "Mỗi vùng đất đi qua đều giữ lại một con tem kỷ niệm, vài tấm phim 35mm chụp vội và vô số tiếng cười.",
        },
        {
          year: "2027",
          title: "Lời hẹn trăm năm",
          content:
            "Trang lưu trữ mới chính thức mở ra trong nắng xuân, trân trọng kính mời bạn đến chung vui cùng hai gia đình.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "NGUYEN THANH TUNG",
        groomAccountNumber: "1048293751",
        brideBankName: "Techcombank",
        brideAccountName: "LE NGOC DIEP",
        brideAccountNumber: "1903748265",
      },
    },
  },
  "tung-manh-ky-uc": {
    plan: "pro",
    heroUrl: "/photos/1.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Cuốn sổ nhỏ cất giữ những ngày chung đôi, gửi bạn cùng mở trang đẹp nhất.",
    defaultGuestName: "Bạn Khả Hân",
    thankYouBody:
      "Cảm ơn bạn đã ghé thăm trang sổ nhỏ và chúc phúc cho ngày chung đôi của tụi mình.",
    content: {
      couple: {
        groomName: "Minh Triết",
        brideName: "Bảo Trâm",
        groomFullName: "Phạm Minh Triết",
        brideFullName: "Võ Bảo Trâm",
        groomParents: "Ông Phạm Quốc Cường & Bà Đặng Thanh Thảo",
        brideParents: "Ông Võ Tấn Phát & Bà Lý Kim Liên",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Từ những mẩu giấy ghi vội đến tấm ảnh dán chung trang sổ, tụi mình hẹn bạn đến chứng kiến chương mới dịu dàng nhất.",
      dressCode: ["#FAF6EE", "#E7DEC8", "#CFA296", "#8D977C", "#B86B5E"],
      story: [
        {
          year: "2020",
          title: "Lần đầu gặp gỡ",
          content:
            "Chiều mưa đầu mùa trước tiệm sách cũ, chiếc ô chung nhỏ xíu trở thành mở đầu cho bao buổi trò chuyện không dứt.",
        },
        {
          year: "2022",
          title: "Buổi hẹn đầu tiên",
          content:
            "Ly cacao ấm và mẩu giấy note viết vội dưới đáy tách vẫn được cả hai ép phẳng giữ lại đến tận hôm nay.",
        },
        {
          year: "2024",
          title: "Những chuyến đi",
          content:
            "Chuyến xe sớm lên đồi thông, vài tấm ảnh chụp vội và tiếng cười vang suốt cung đường gió nhẹ.",
        },
        {
          year: "2027",
          title: "Lời hẹn chung đôi",
          content:
            "Cuốn sổ kỷ niệm chính thức mở sang trang ngày cưới, rất mong có bạn cùng chung vui bên hai gia đình.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "PHAM MINH TRIET",
        groomAccountNumber: "1052839471",
        brideBankName: "Techcombank",
        brideAccountName: "VO BAO TRAM",
        brideAccountNumber: "1903928475",
      },
    },
  },
  "nhung-ngay-minh-co-nhau": {
    plan: "pro",
    heroUrl: "/photos/1.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Cuốn nhật ký Polaroid nhỏ ghi lại hành trình thương yêu của tụi mình.",
    defaultGuestName: "Bạn Thanh Xuân",
    thankYouBody:
      "Chiếc thiệp giống như cuốn nhật ký nhỏ — cảm ơn bạn đã cùng chúng mình viết tiếp trang đẹp nhất này.",
    content: {
      couple: {
        groomName: "Quang Huy",
        brideName: "Thảo Nguyên",
        groomFullName: "Trần Quang Huy",
        brideFullName: "Nguyễn Thảo Nguyên",
        groomParents: "Ông Trần Văn Minh & Bà Lê Thị Ngọc Lan",
        brideParents: "Ông Nguyễn Hoàng Dũng & Bà Phạm Thu Hà",
      },
      date: "2027-04-18T10:30:00+07:00",
      quote:
        "Giữa hàng ngàn khoảnh khắc vội qua, tụi mình chọn giữ từng bức ảnh chụp lấy liền để kể lại câu chuyện chung đôi.",
      dressCode: ["#FAF9F5", "#E8DDD0", "#D9B9B3", "#9BA391", "#6E6359"],
      story: [
        {
          year: "2021",
          title: "Trang nhật ký đầu tiên",
          content:
            "Tấm ảnh chụp vội dưới mái hiên nắng chiều trở thành trang mở đầu dịu dàng nhất trong cuốn sổ nhỏ.",
        },
        {
          year: "2023",
          title: "Những buổi dạo phố",
          content:
            "Ly trà ấm cuối tuần và hai mẩu vé phim được kẹp chung một góc vở cho đến tận bây giờ.",
        },
        {
          year: "2025",
          title: "Chuyến đi mùa thu",
          content:
            "Một chiếc máy ảnh phim nhỏ, vài cuộn ảnh trắng đen và rất nhiều tiếng cười dọc sườn đồi gió.",
        },
        {
          year: "2027",
          title: "Trang đẹp nhất",
          content:
            "Cuốn nhật ký bước sang chương mới mang tên gia đình, rất mong được đón bạn đến chung vui trọn vẹn.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "TRAN QUANG HUY",
        groomAccountNumber: "1063948271",
        brideBankName: "Techcombank",
        brideAccountName: "NGUYEN THAO NGUYEN",
        brideAccountNumber: "1904837261",
      },
    },
  },
  "mua-thuong": {
    plan: "pro",
    heroUrl: "/photos/1.webp",
    eyebrow: "Thiệp mời tham dự lễ cưới",
    heroSubtitle: "Hộp kỷ vật vải lanh và nhánh lúa thơm gửi trao ngày chung đôi.",
    defaultGuestName: "Bạn Minh Khang",
    thankYouBody:
      "Cảm ơn bạn đã đến chung vui và góp thêm một kỷ niệm ấm áp vào ngày đặc biệt của hai gia đình.",
    content: {
      couple: {
        groomName: "Hoàng Lâm",
        brideName: "Ngọc Diệp",
        groomFullName: "Lê Hoàng Lâm",
        brideFullName: "Đỗ Ngọc Diệp",
        groomParents: "Ông Lê Văn Thành & Bà Phạm Thị Hương",
        brideParents: "Ông Đỗ Minh Đức & Bà Trần Thu Thủy",
      },
      date: "2027-03-20T10:00:00+07:00",
      quote:
        "Giữa hương lúa chín và nắng sớm hiên nhà, hai đứa hẹn nhau viết tiếp những ngày an yên bên gia đình.",
      dressCode: ["#F2EAE0", "#D6B472", "#C89B90", "#7F876B", "#8E6E53"],
      story: [
        {
          year: "2020",
          title: "Buổi chiều đầu thu",
          content:
            "Quán cà phê nhỏ nép bên giàn hoa giấy rực nắng, lần đầu gặp mà ngỡ đã quen tự bao giờ.",
        },
        {
          year: "2022",
          title: "Con đường rợp nắng",
          content:
            "Những buổi tan làm chở nhau qua con phố nhỏ đầy lá me bay và tiếng cười giòn tan.",
        },
        {
          year: "2024",
          title: "Chuyến đi miền đồi",
          content:
            "Bó hoa dại hái vội ven triền cỏ và vài tấm ảnh chụp chung trở thành kỷ vật cất mãi trong túi vải.",
        },
        {
          year: "2027",
          title: "Về chung một nhà",
          content:
            "Hai bàn tay nắm chặt bước vào lễ đường ấm áp, rất mong được đón bạn đến sẻ chia niềm vui.",
        },
      ],
      heroPhotoId: "demo-hero",
      groomPhotoId: "demo-groom",
      bridePhotoId: "demo-bride",
      gift: {
        groomBankName: "Vietcombank",
        groomAccountName: "LE HOANG LAM",
        groomAccountNumber: "1072948512",
        brideBankName: "Techcombank",
        brideAccountName: "DO NGOC DIEP",
        brideAccountNumber: "1905829174",
      },
    },
  },
};

const NEW_TEMPLATE_DEMO_COUPLES: Record<
  string,
  {
    groomName: string;
    brideName: string;
    groomSaintName?: string;
    brideSaintName?: string;
    groomFullName: string;
    brideFullName: string;
    groomParents?: string;
    brideParents?: string;
    quote?: string;
    story?: Array<{ year: string; title: string; content: string }>;
  }
> = {
  "flowery-white": {
    groomName: "Văn Long",
    brideName: "Thu Hà",
    groomFullName: "Hoàng Văn Long",
    brideFullName: "Nguyễn Thị Thu Hà",
  },
  "moc-huong-nang-thu": {
    groomName: "Đăng Khoa",
    brideName: "Mỹ Duyên",
    groomFullName: "Trần Đăng Khoa",
    brideFullName: "Nguyễn Mỹ Duyên",
  },
  "minimal-red": {
    groomName: "Quốc Anh",
    brideName: "Cát Tường",
    groomFullName: "Phan Quốc Anh",
    brideFullName: "Lê Thị Cát Tường",
  },
  "do-ruou-vang": {
    groomName: "Duy Khang",
    brideName: "Thu Hà",
    groomFullName: "Lý Duy Khang",
    brideFullName: "Phan Thu Hà",
  },
  "long-phung": {
    groomName: "Hoài Nam",
    brideName: "Ngọc Linh",
    groomFullName: "Phan Hoài Nam",
    brideFullName: "Lê Ngọc Linh",
  },
  "chu-sa-long-phung": {
    groomName: "Quang Khải",
    brideName: "Thanh Uyên",
    groomFullName: "Hoàng Quang Khải",
    brideFullName: "Trần Thanh Uyên",
  },
  "bich-ngoc-hoang-trieu": {
    groomName: "Quốc Đạt",
    brideName: "Khánh Huyền",
    groomFullName: "Trần Quốc Đạt",
    brideFullName: "Nguyễn Khánh Huyền",
  },
  "rang-hong-hoang-hon": {
    groomName: "Hoàng Việt",
    brideName: "Khánh Linh",
    groomFullName: "Phạm Hoàng Việt",
    brideFullName: "Vũ Khánh Linh",
  },
  "long-phung-ep4": {
    groomName: "Bảo Long",
    brideName: "Thanh Phụng",
    groomFullName: "Nguyễn Bảo Long",
    brideFullName: "Trần Thanh Phụng",
  },
  "bach-nguyet": {
    groomName: "Minh Quân",
    brideName: "Bạch Nguyệt",
    groomFullName: "Lê Minh Quân",
    brideFullName: "Nguyễn Bạch Nguyệt",
  },
  "lam-hoa-vien": {
    groomName: "Quang Huy",
    brideName: "Thanh Trúc",
    groomFullName: "Trần Quang Huy",
    brideFullName: "Lê Thanh Trúc",
  },
  "bach-tra-suong-mai": {
    groomName: "Đức Minh",
    brideName: "Ngọc Trà",
    groomFullName: "Lê Đức Minh",
    brideFullName: "Trần Ngọc Trà",
  },
  "song-hac-kim-van": {
    groomName: "Quốc Thái",
    brideName: "Huyền Trang",
    groomFullName: "Nguyễn Quốc Thái",
    brideFullName: "Phan Huyền Trang",
  },
  "hac-vu-luu-ly": {
    groomName: "Minh Triết",
    brideName: "Lưu Ly",
    groomFullName: "Lê Minh Triết",
    brideFullName: "Trần Lưu Ly",
  },
  "diem-phan-kim-to": {
    groomName: "Gia Hưng",
    brideName: "Uyển Nhi",
    groomFullName: "Vũ Gia Hưng",
    brideFullName: "Đỗ Uyển Nhi",
  },
  "phi-thuy-dong-duong": {
    groomName: "Thế Vinh",
    brideName: "Khánh Linh",
    groomFullName: "Lâm Thế Vinh",
    brideFullName: "Hoàng Khánh Linh",
  },
  "ho-phach-mat-thu": {
    groomName: "Huy Hoàng",
    brideName: "Thùy Dung",
    groomFullName: "Vũ Huy Hoàng",
    brideFullName: "Trần Thùy Dung",
  },
  "lam-tu-ngoc-suong": {
    groomName: "Minh Quân",
    brideName: "Ngọc Sương",
    groomFullName: "Lê Minh Quân",
    brideFullName: "Đặng Ngọc Sương",
  },
  "tu-dang-da-khuc": {
    groomName: "Đăng Khoa",
    brideName: "Dạ Thảo",
    groomFullName: "Nguyễn Đăng Khoa",
    brideFullName: "Trần Dạ Thảo",
  },
  "huyen-kim-long-phung": {
    groomName: "Long Vũ",
    brideName: "Phụng Hoàng",
    groomFullName: "Lê Long Vũ",
    brideFullName: "Nguyễn Phụng Hoàng",
  },
  "hac-kim-nhat-thuc": {
    groomName: "Nhật Minh",
    brideName: "Kim Cương",
    groomFullName: "Trần Nhật Minh",
    brideFullName: "Vũ Kim Cương",
  },
  "da-yen-pha-le": {
    groomName: "Minh Quân",
    brideName: "Diễm Quỳnh",
    groomFullName: "Lý Minh Quân",
    brideFullName: "Trịnh Diễm Quỳnh",
  },
  "mac-lam-kim-tuyen": {
    groomName: "Hoàng Bách",
    brideName: "Khánh Linh",
    groomFullName: "Vũ Hoàng Bách",
    brideFullName: "Đỗ Khánh Linh",
  },
  "anh-dao-phan-tuyet": {
    groomName: "Nhật Minh",
    brideName: "Hạ Băng",
    groomFullName: "Vũ Nhật Minh",
    brideFullName: "Đặng Hạ Băng",
  },
  "do-truyen-thong": {
    groomName: "Gia Khánh",
    brideName: "Quỳnh Anh",
    groomFullName: "Phan Gia Khánh",
    brideFullName: "Phạm Quỳnh Anh",
  },
  "yen-chi-mau-don": {
    groomName: "Hoàng Long",
    brideName: "Bảo Ngọc",
    groomFullName: "Đặng Hoàng Long",
    brideFullName: "Vũ Bảo Ngọc",
  },
  "nau-toi-gian": {
    groomName: "Hoàng Nam",
    brideName: "Thảo Vy",
    groomFullName: "Nguyễn Hoàng Nam",
    brideFullName: "Trần Thảo Vy",
  },
  "phuong-loan-gam-do": {
    groomName: "Trung Hiếu",
    brideName: "Minh Nguyệt",
    groomFullName: "Trần Trung Hiếu",
    brideFullName: "Lê Minh Nguyệt",
  },
  "thanh-mai-ngoc-lan": {
    groomName: "Quốc Bảo",
    brideName: "Tuệ Anh",
    groomFullName: "Phạm Quốc Bảo",
    brideFullName: "Võ Tuệ Anh",
  },
  "song-hy-v2-do": {
    groomName: "Đức Trí",
    brideName: "Mai Phương",
    groomFullName: "Trịnh Đức Trí",
    brideFullName: "Lâm Mai Phương",
  },
  "song-phung-bich-dao": {
    groomName: "Bảo Long",
    brideName: "Phượng Uyên",
    groomFullName: "Phan Bảo Long",
    brideFullName: "Ngô Phượng Uyên",
  },
  "to-hong-lua-tham": {
    groomName: "Minh Hoàng",
    brideName: "Mỹ Ngọc",
    groomFullName: "Phạm Minh Hoàng",
    brideFullName: "Hồ Mỹ Ngọc",
  },
  "vuonkinh-xanh": {
    groomName: "Quang Huy",
    brideName: "Thảo Vy",
    groomFullName: "Trần Quang Huy",
    brideFullName: "Lê Thảo Vy",
  },
  "ban-sac-huong-cang": {
    groomName: "Vĩnh Hưng",
    brideName: "Diễm My",
    groomFullName: "Tạ Vĩnh Hưng",
    brideFullName: "Trần Diễm My",
  },
  "cuu-long-hy-yen": {
    groomName: "Lôi Lạc",
    brideName: "Bạch Mai",
    groomFullName: "Lôi Lạc",
    brideFullName: "Trần Bạch Mai",
  },
  "da-anh-huong-cang": {
    groomName: "Triệu Vỹ",
    brideName: "Mạn Ngọc",
    groomFullName: "Lương Triệu Vỹ",
    brideFullName: "Trương Mạn Ngọc",
  },
  "hao-quang-huong-cang": {
    groomName: "Đức Hoa",
    brideName: "Gia Hân",
    groomFullName: "Lưu Đức Hoa",
    brideFullName: "Lý Gia Hân",
  },
  "huong-cang-dem-neon": {
    groomName: "Gia Vệ",
    brideName: "Nhã Kỳ",
    groomFullName: "Vương Gia Vệ",
    brideFullName: "Thư Nhã Kỳ",
  },
  "sen-ngoc-tram-nam": {
    groomName: "Bá Long",
    brideName: "Thúy Vy",
    groomFullName: "Nguyễn Bá Long",
    brideFullName: "Đinh Thúy Vy",
  },
  "mot-thoi-de-nho": {
    groomName: "Minh Quân",
    brideName: "Khánh Vân",
    groomFullName: "Nguyễn Minh Quân",
    brideFullName: "Trần Khánh Vân",
  },
  "nhat-ky-mua-yeu": {
    groomName: "Hoàng Nam",
    brideName: "Phương Anh",
    groomFullName: "Nguyễn Hoàng Nam",
    brideFullName: "Trần Phương Anh",
    story: [
      {
        year: "2021",
        title: "Trang nhật ký đầu tiên",
        content: "Cơn mưa chiều tháng Mười níu hai người xa lạ đứng chung mái hiên quán sách cũ, mở đầu cho những dòng viết tay còn dang dở.",
      },
      {
        year: "2023",
        title: "Cuộn phim mùa hạ",
        content: "Cùng nhau rong ruổi qua những cung đường đầy nắng gió, lưu lại từng bức ảnh Polaroid nhỏ xíu dán kín một góc bàn.",
      },
      {
        year: "2025",
        title: "Lời hẹn dưới ánh đèn vàng",
        content: "Chiếc nhẫn giản dị lồng vào tay trong buổi tối bình yên, khép lại những ngày chờ đợi để bước sang chương mới.",
      },
      {
        year: "2027",
        title: "Chung một mái nhà",
        content: "Gửi tấm thiệp nhỏ thay lời mời chân thành, mong được đón bạn đến chứng kiến ngày tụi mình chính thức về chung một nhà.",
      },
    ],
  },
  "chuyen-bay-tram-nam": {
    groomName: "Đức Anh",
    brideName: "Khánh Vân",
    groomFullName: "Nguyễn Đức Anh",
    brideFullName: "Phạm Khánh Vân",
    story: [
      {
        year: "2022",
        title: "Chuyến bay định mệnh",
        content: "Số ghế 14A & 14B trên chuyến bay đêm Hà Nội — Sài Gòn vô tình nối hai cuộc đời bận rộn thành một điểm hẹn chung.",
      },
      {
        year: "2024",
        title: "Những dặm bay xa",
        content: "Hai năm yêu xa nối dài bằng những tấm thẻ lên máy bay ép phẳng trong sổ tay và những buổi đón nhau ở ga đến.",
      },
      {
        year: "2026",
        title: "Lời cầu hôn lúc hoàng hôn",
        content: "Chiếc nhẫn trao nhau bên khung cửa sổ nhìn ra đường băng rực nắng, khép lại mọi chuyến đi một mình.",
      },
      {
        year: "2027",
        title: "Hạ cánh về chung một nhà",
        content: "Trân trọng mời bạn lên chuyến bay đặc biệt mang tên Hạnh Phúc cùng tụi mình trong ngày trọng đại.",
      },
    ],
  },
  "nhat-bao-hy-su": {
    groomName: "Tuấn Kiệt",
    brideName: "Minh Thư",
    groomFullName: "Lê Tuấn Kiệt",
    brideFullName: "Trần Minh Thư",
    story: [
      {
        year: "2021",
        title: "Bản tin đầu tiên",
        content: "Buổi sáng cà phê bên sạp báo góc phố, anh mượn cây bút chì của em để giải ô chữ còn bỏ ngỏ.",
      },
      {
        year: "2023",
        title: "Những trang viết chung",
        content: "Từ những mẩu tin nhắn hỏi thăm mỗi tối đến những chuyến dạo chơi cuối tuần qua từng con hẻm nhỏ.",
      },
      {
        year: "2025",
        title: "Lời hẹn trang nhất",
        content: "Một cái gật đầu dịu dàng bên bàn trà quen, chính thức mở ra chuyên mục mới cho hai gia đình.",
      },
      {
        year: "2027",
        title: "Ấn bản Ngày Cưới",
        content: "Hân hạnh gửi tới bạn số báo đặc biệt ghi dấu ngày tụi mình chính thức nên duyên vợ chồng.",
      },
    ],
  },
  "net-ve-chung-doi": {
    groomName: "Gia Bảo",
    brideName: "Bảo Nhi",
    groomFullName: "Trần Gia Bảo",
    brideFullName: "Nguyễn Bảo Nhi",
    story: [
      {
        year: "2021",
        title: "Bức phác họa đầu tiên",
        content: "Em vẽ tặng anh tấm thiệp màu nước nhỏ trong chiều mưa ở xưởng vẽ, mở đầu cho bao buổi hẹn hò dễ thương.",
      },
      {
        year: "2023",
        title: "Khu vườn mùa xuân",
        content: "Những cuối tuần dạo công viên, chụp ảnh vui nhộn và tích góp từng món đồ gốm xinh cho tổ ấm tương lai.",
      },
      {
        year: "2025",
        title: "Hộp nhẫn màu pastel",
        content: "Giữa cánh đồng hoa cúc họa mi nở rộ, lời hứa bên nhau trọn đời được viết nắn nót trên tấm thiệp tay.",
      },
      {
        year: "2027",
        title: "Về chung một mái ấm",
        content: "Mong được đón tất cả bạn bè thân thương đến chia vui cùng đám cưới nhỏ xinh của hai đứa.",
      },
    ],
  },
  "dau-son-trang-lich": {
    groomName: "Minh Đăng",
    brideName: "Thanh Trúc",
    groomFullName: "Phạm Minh Đăng",
    brideFullName: "Võ Thanh Trúc",
    story: [
      {
        year: "2021",
        title: "Ngày đánh dấu đầu tiên",
        content: "Cuộc gặp gỡ tình cờ trong buổi triển lãm thiết kế tối giản vào một chiều tháng Tư đầy nắng.",
      },
      {
        year: "2023",
        title: "Cùng chung nhịp sống",
        content: "Những tờ lịch bàn đánh dấu từng kỷ niệm nhỏ, từng chuyến đi và những bữa tối tự nấu ấm áp.",
      },
      {
        year: "2025",
        title: "Khoanh tròn một ngày hẹn",
        content: "Anh chọn ngày đẹp nhất trong năm để khoanh bút đỏ, ngỏ lời mời em đồng hành suốt quãng đời còn lại.",
      },
      {
        year: "2027",
        title: "Trang lịch trọng đại",
        content: "Trân trọng kính mời bạn cùng lật sang tờ lịch đẹp nhất đánh dấu ngày chung đôi của chúng mình.",
      },
    ],
  },
  "hoa-net-binh-yen": {
    groomName: "Nhật Huy",
    brideName: "An Nhiên",
    groomFullName: "Đặng Nhật Huy",
    brideFullName: "Lê An Nhiên",
    story: [
      {
        year: "2020",
        title: "Nét chì đầu tiên",
        content: "Hai người bạn chung sở thích hội họa gặp nhau bên giá vẽ và những trang giấy mỹ thuật còn thơm mùi gỗ.",
      },
      {
        year: "2023",
        title: "Bình yên mỗi ngày",
        content: "Không ồn ào phô trương, tình yêu lớn lên nhẹ nhàng như từng nét mực mảnh nối liền thành hình.",
      },
      {
        year: "2025",
        title: "Bức chân dung trọn vẹn",
        content: "Chiếc nhẫn giản đơn lồng vào tay trong căn phòng tràn ngập nắng sớm và hương trà nhài dịu nhẹ.",
      },
      {
        year: "2027",
        title: "Họa nét trăm năm",
        content: "Rất hân hạnh được đón tiếp bạn đến chung vui trong ngày khởi đầu an yên của hai gia đình.",
      },
    ],
  },
  "hy-sac-son-vang": {
    groomName: "Thành Đạt",
    brideName: "Ngọc Mai",
    groomFullName: "Nguyễn Thành Đạt",
    brideFullName: "Hoàng Ngọc Mai",
    story: [
      {
        year: "2022",
        title: "Mùa xuân gặp gỡ",
        content: "Nhờ sự se duyên của hai bên gia đình trong dịp đầu xuân, hai đứa có buổi trò chuyện thân tình đầu tiên.",
      },
      {
        year: "2024",
        title: "Thương nhau từ nếp nhà",
        content: "Càng tìm hiểu càng trân trọng sự hiếu thảo, chân thành và nếp sống ấm áp của hai gia đình.",
      },
      {
        year: "2026",
        title: "Lễ Dạm Ngõ ấm cúng",
        content: "Trầu cau thắm đượm trong ngày hai họ chính thức nhận mặt, định ngày lành tháng tốt cho đôi trẻ.",
      },
      {
        year: "2027",
        title: "Ngày vui sum vầy",
        content: "Kính mời quý quan khách, bà con họ hàng cùng đến dự lễ thành hôn và chung vui cùng hai họ.",
      },
    ],
  },
  "anh-sang-thanh-duong": {
    groomSaintName: "Giuse",
    brideSaintName: "Maria",
    groomName: "Minh Quân",
    brideName: "Thảo Vy",
    groomFullName: "Nguyễn Minh Quân",
    brideFullName: "Trần Thảo Vy",
    groomParents: "*Gioan Baotixita* Nguyễn Văn An & *Maria* Lê Thị Bình",
    brideParents: "*Phêrô* Trần Văn Cường & *Anna* Phạm Thị Dung",
    quote: "“Sự gì Thiên Chúa đã kết hợp, loài người không được phân ly.” — Mt 19, 6",
    story: [
      {
        year: "2021",
        title: "Gặp nhau trong ca đoàn",
        content: "Từ những buổi tập hát cuối tuần nơi góc giáo đường bình yên, hai trái tim lặng lẽ tìm thấy sự đồng điệu.",
      },
      {
        year: "2023",
        title: "Cùng bước trong đức tin",
        content: "Chia sẻ với nhau từng lời cầu nguyện, nâng đỡ nhau qua bao thử thách để tình yêu ngày càng vững bền.",
      },
      {
        year: "2025",
        title: "Lời thưa trước Bàn Thờ",
        content: "Dưới ánh nắng rọi qua khung kính màu thánh đường, cả hai trao nhau lời hứa thủy chung suốt đời.",
      },
      {
        year: "2027",
        title: "Thánh Lễ",
        content: "Hân hạnh kính mời quý Cha, quý Tu sĩ cùng gia đình và bạn bè đến hiệp dâng Thánh lễ cầu nguyện cho đôi tân hôn.",
      },
    ],
  },
  "thien-thanh-hoa-hue": {
    groomSaintName: "Phêrô",
    brideSaintName: "Têrêsa",
    groomName: "Hoàng Nam",
    brideName: "Bảo Ngọc",
    groomFullName: "Phạm Hoàng Nam",
    brideFullName: "Lê Bảo Ngọc",
    groomParents: "*Giuse* Phạm Văn Đức & *Têrêsa* Hoàng Thị Hoa",
    brideParents: "*Đaminh* Lê Văn Hùng & *Mácta* Đặng Thị Lan",
    quote: "“Đức mến thì nhẫn nhục, hiền hậu… Đức mến không bao giờ mất được.” — 1 Cr 13, 4–8",
    story: [
      {
        year: "2022",
        title: "Bó hoa huệ tháng Năm",
        content: "Cuộc gặp gỡ dịu dàng sau Thánh Lễ sáng Chúa Nhật mở đầu cho những buổi sẻ chia chân thành.",
      },
      {
        year: "2024",
        title: "Bình an bên nhau",
        content: "Tình yêu lớn lên trong sự dịu dàng, bao dung và niềm tin tưởng vững chắc dưới ơn lành của Chúa.",
      },
      {
        year: "2026",
        title: "Giao ước yêu thương",
        content: "Cùng hai gia đình chuẩn bị cho ngày trọng đại, nâng niu từng nhành hoa huệ trắng tinh khôi.",
      },
      {
        year: "2027",
        title: "Hồng ân kết hợp",
        content: "Kính mời quý khách đến hiệp thông Thánh lễ và chung chia niềm vui cùng hai gia đình.",
      },
    ],
  },
  "am-ap-nguyen-duong": {
    groomSaintName: "Gioan",
    brideSaintName: "Anna",
    groomName: "Bảo Khang",
    brideName: "Ngọc Hân",
    groomFullName: "Đỗ Bảo Khang",
    brideFullName: "Vũ Ngọc Hân",
    groomParents: "*Antôn* Đỗ Văn Khải & *Maria* Ngô Thị Liên",
    brideParents: "*Phaolô* Vũ Văn Minh & *Anna* Bùi Thị Nga",
    quote: "“Còn tôi và gia đình tôi, chúng tôi sẽ phụng sự Đức Chúa.” — Gs 24, 15",
    story: [
      {
        year: "2021",
        title: "Ánh nến đêm vọng",
        content: "Trong bầu khí ấm áp của ngôi nguyện đường cổ, ánh nhìn đầu tiên đã neo lại một kỷ niệm khó quên.",
      },
      {
        year: "2023",
        title: "Đồng hành mỗi chặng đường",
        content: "Từ những bức thư tay mộc mạc đến những buổi chiều cùng nhau chăm chút cho mái ấm tương lai.",
      },
      {
        year: "2025",
        title: "Nhẫn cưới khắc lời nguyện",
        content: "Đôi nhẫn vàng trao tay trước sự chứng giám của song thân hai họ trong buổi chiều tràn đầy ân sủng.",
      },
      {
        year: "2027",
        title: "Chung một đức tin",
        content: "Rất hân hạnh được đón tiếp quý khách đến chung vui trong Thánh lễ và bữa tiệc thân mật.",
      },
    ],
  },
  "thanh-an-tinh-khoi": {
    groomSaintName: "Phaolô",
    brideSaintName: "Mácta",
    groomName: "Gia Huy",
    brideName: "Minh Anh",
    groomFullName: "Ngô Gia Huy",
    brideFullName: "Bùi Minh Anh",
    groomParents: "*Tôma* Ngô Văn Phúc & *Cecilia* Lý Thị Quỳnh",
    brideParents: "*Luca* Bùi Văn Sơn & *Catarina* Đinh Thị Trang",
    quote: "“Thiên Chúa là tình yêu; ai ở lại trong tình yêu thì ở lại trong Thiên Chúa.” — 1 Ga 4, 16",
    story: [
      {
        year: "2022",
        title: "Khởi đầu tinh khôi",
        content: "Một buổi sáng Chúa Nhật nắng nhẹ nơi sân nhà thờ, câu chào đơn sơ trở thành điểm khởi đầu cho cả hành trình.",
      },
      {
        year: "2024",
        title: "Giản đơn mà sâu sắc",
        content: "Không cần những lời hoa mỹ, hai đứa học cách lắng nghe và trân trọng từng phút giây bình yên bên nhau.",
      },
      {
        year: "2026",
        title: "Lời thề trọn đời",
        content: "Chọn sự thanh khiết của sắc trắng làm dấu ấn cho ngày đôi ta chính thức bước vào đời sống hôn nhân.",
      },
      {
        year: "2027",
        title: "Tạ ơn hồng ân",
        content: "Trân trọng kính mời quý khách đến tham dự Thánh lễ và nâng ly chúc mừng cùng hai gia đình.",
      },
    ],
  },
  "chateau-jardin-ivory": {
    groomName: "Đăng Khoa",
    brideName: "Huỳnh Như",
    groomFullName: "Nguyễn Đăng Khoa",
    brideFullName: "Võ Huỳnh Như",
    groomParents: "Ông Nguyễn Văn Minh & Bà Trần Thị Lan",
    brideParents: "Ông Võ Hoàng Nam & Bà Phạm Thị Hương",
    quote:
      "Giữa khu vườn yên bình và ánh nắng dịu dàng, tụi mình chọn nắm tay nhau đi qua những mùa đẹp nhất của cuộc đời.",
    story: [
      {
        year: "2022",
        title: "Buổi chiều đầu tiên",
        content:
          "Giữa khu vườn nhỏ ngập nắng, cuộc trò chuyện tình cờ mở ra hành trình gắn bó dài lâu.",
      },
      {
        year: "2024",
        title: "Cùng đi qua bốn mùa",
        content:
          "Những chuyến đi xa, những lần sẻ chia lặng thầm khiến cả hai thêm trân quý từng phút giây bên nhau.",
      },
      {
        year: "2026",
        title: "Lời thệ ước",
        content:
          "Dưới vòm hoa trắng dịu êm, một lời hẹn trăm năm được trao bằng tất cả chân thành.",
      },
    ],
  },
  "hoai-niem-song-hy": {
    groomName: "Minh Quân",
    brideName: "Ngọc Anh",
    groomFullName: "Trần Minh Quân",
    brideFullName: "Nguyễn Ngọc Anh",
    groomParents: "Ông Trần Văn Hùng & Bà Lê Thị Mai",
    brideParents: "Ông Nguyễn Quốc Dũng & Bà Phạm Thu Hà",
    quote:
      "Qua bao mùa gió nắng, niềm vui giản dị nhất vẫn là được nắm tay nhau bước về chung một mái nhà.",
    story: [
      {
        year: "2021",
        title: "Lần đầu gặp gỡ",
        content:
          "Một buổi chiều mùa thu dịu nắng, cuộc trò chuyện tình cờ đã mở ra hành trình gắn bó dài lâu.",
      },
      {
        year: "2024",
        title: "Cùng nhau trưởng thành",
        content:
          "Đi qua nhiều mùa mưa nắng, sự lắng nghe và sẻ chia khiến cả hai thêm trân quý từng phút giây bên nhau.",
      },
      {
        year: "2027",
        title: "Chung một mái nhà",
        content:
          "Trong niềm vui đoàn tụ của hai gia đình, chúng mình trân trọng trao nhau lời hẹn trăm năm.",
      },
    ],
  },
  "hy-su-nha-meo": {
    groomName: "Minh Khang",
    brideName: "Thanh Hà",
    groomFullName: "Lê Minh Khang",
    brideFullName: "Phạm Thanh Hà",
    groomParents: "Ông Lê Đức Thắng & Bà Trần Thị Lan",
    brideParents: "Ông Phạm Quốc Bảo & Bà Vũ Thu Trang",
    quote:
      "Hạnh phúc chẳng ở đâu xa, chỉ là mỗi sáng thức dậy được cùng nhau pha tách trà ấm.",
    story: [
      {
        year: "Lần đầu",
        title: "Buổi trà chiều đầu tiên",
        content:
          "Bên bàn trà nhỏ ấm áp, một lời chào lịch thiệp đã mở ra câu chuyện dài lâu của cả hai.",
      },
      {
        year: "Gắn bó",
        title: "Che ô qua ngày mưa",
        content:
          "Chẳng ngại mưa gió bất chợt, luôn nhường trọn phần ấm áp và khô ráo cho người thương.",
      },
      {
        year: "Về chung nhà",
        title: "Chỉnh nơ trước giờ lễ",
        content:
          "Trước khoảnh khắc trọng đại, đôi bàn tay dịu dàng chăm chút từng nếp áo để cùng bước vào ngày vui.",
      },
    ],
  },
  "meo-cam-ruoc-dau": {
    groomName: "Hoàng Nam",
    brideName: "Lan Chi",
    groomFullName: "Nguyễn Hoàng Nam",
    brideFullName: "Đặng Lan Chi",
    groomParents: "Ông Nguyễn Văn Minh & Bà Phạm Thị Hương",
    brideParents: "Ông Đặng Quốc Tuấn & Bà Lê Thu Thảo",
    quote:
      "Chẳng cần hoa mỹ xa xôi, chỉ cần cùng nhau đi qua mọi ngày nắng mưa với thật nhiều tiếng cười.",
    story: [
      {
        year: "Lần đầu",
        title: "Buổi trà sữa nhớ đời",
        content:
          "Vừa muốn ghi điểm lịch lãm, chú rể lại lóng ngóng làm văng trà sữa ngay buổi hẹn đầu.",
      },
      {
        year: "Ăn hỏi",
        title: "Bưng mâm quả đổ mồ hôi",
        content:
          "Ngày sang thưa chuyện hai họ, hồi hộp đến mức mồ hôi lấm tấm nhưng vẫn cười thật tươi.",
      },
      {
        year: "Cầu hôn",
        title: "Mở nhầm hộp nhẫn",
        content:
          "Chân thành quỳ xuống trao lời hẹn ước, chỉ tiếc hộp nhẫn lại xoay ngược về phía mình.",
      },
    ],
  },
  "noc-nha-munchkin": {
    groomName: "Gia Bảo",
    brideName: "Thảo My",
    groomFullName: "Trần Gia Bảo",
    brideFullName: "Nguyễn Thảo My",
    groomParents: "Ông Trần Quốc Huy & Bà Lê Thị Mai",
    brideParents: "Ông Nguyễn Minh Đức & Bà Phạm Hồng Nhung",
    quote:
      "Chẳng ngại cúi thấp hay nhường bước, chỉ mong mỗi ngày về nhà đều nghe thấy tiếng cười của nhau.",
    story: [
      {
        year: "2022",
        title: "Chiều mưa ở tiệm sách cũ",
        content:
          "Cả hai tình cờ trú mưa cùng một góc hành lang và chạm tay vào cuốn sách cuối cùng trên kệ. Không ngờ buổi chiều hôm ấy lại mở ra những tin nhắn kéo dài tới tận khuya.",
      },
      {
        year: "2024",
        title: "Chuyến đi Đà Lạt đáng nhớ",
        content:
          "Mùa thu năm ấy hai đứa lạc đường giữa đồi thông, giận dỗi vì quán quen đóng cửa rồi lại bật cười dưới cơn mưa phùn. Từ đó cả hai hiểu rằng, dù đi đâu vẫn muốn đi cùng nhau.",
      },
      {
        year: "2026",
        title: "Lời hẹn dưới ánh đèn vàng",
        content:
          "Trong bữa tối kỷ niệm bốn năm giản dị, anh hồi hộp đến mức nói lắp cả câu hỏi quan trọng nhất. Giữa tiếng cười ấm áp ấy, cả hai chọn về chung một nhà.",
      },
    ],
  },
  "meo-muop-xom-nho": {
    groomName: "Quốc Huy",
    brideName: "Ngọc Anh",
    groomFullName: "Lê Quốc Huy",
    brideFullName: "Phạm Ngọc Anh",
    groomParents: "Ông Lê Minh Tuấn & Bà Trần Thị Lan",
    brideParents: "Ông Phạm Văn Hùng & Bà Nguyễn Thu Trang",
    quote:
      "Đi qua bao mùa nắng mưa bên con hẻm nhỏ, bình yên nhất vẫn là cùng nhau về chung một mái nhà.",
    story: [
      {
        year: "2018",
        title: "Những buổi tan trường năm ấy",
        content:
          "Cùng lớn lên trên một con hẻm nhỏ, hai đứa quen nhau từ những buổi chiều đợi tan học và câu chuyện vụn vặt chẳng đầu chẳng cuối.",
      },
      {
        year: "2021",
        title: "Cơn mưa bất chợt cuối thu",
        content:
          "Lần đầu cả hai đi bộ rất chậm về nhà giữa chiều mưa rào, chia nhau chút hơi ấm giản dị mà nhớ mãi tới nhiều năm sau.",
      },
      {
        year: "2026",
        title: "Về chung một mái nhà",
        content:
          "Sau tám năm thanh mai trúc mã, một lời hẹn chân thành dưới giàn hoa giấy đầu ngõ đã đưa hai gia đình gần nhau hơn trong ngày vui hôm nay.",
      },
    ],
  },
  "nga-xanh-va-ragdoll": {
    groomName: "Hoàng Nam",
    brideName: "Thanh Hà",
    groomFullName: "Trần Hoàng Nam",
    brideFullName: "Nguyễn Thanh Hà",
    groomParents: "Ông Trần Đức Minh & Bà Lê Thị Hạnh",
    brideParents: "Ông Nguyễn Quang Hải & Bà Phạm Thu Thủy",
    quote:
      "Chẳng cần những lời ồn ào, bình yên lớn nhất chính là được lặng lẽ đi cạnh nhau qua từng mùa năm tháng.",
    story: [
      {
        year: "2020",
        title: "Lần đầu gặp gỡ giữa chiều yên",
        content:
          "Chẳng có những lời ồn ào, cả hai vô tình chú ý cùng một cuốn sách cũ trên kệ gỗ. Từ cuộc trò chuyện ngắn ngủi hôm ấy, những buổi hẹn bình dị bắt đầu.",
      },
      {
        year: "2023",
        title: "Những ngày mưa bình yên",
        content:
          "Qua bao bận rộn, điều đáng nhớ nhất vẫn là cảm giác thong thả bên tách trà ấm, nghe nhau kể chuyện thường ngày chẳng cần vội vã.",
      },
      {
        year: "2026",
        title: "Một lời hẹn trọn đời",
        content:
          "Giữa khoảng trời chiều dịu mát, một lời cầu hôn chân thành đã khép lại chặng đường hẹn hò và mở ra hành trình mới chung một mái nhà.",
      },
    ],
  },
  "bengal-va-tai-cup": {
    groomName: "Gia Bảo",
    brideName: "Minh Thư",
    groomFullName: "Lê Gia Bảo",
    brideFullName: "Đặng Minh Thư",
    groomParents: "Ông Lê Hoàng Sơn & Bà Vũ Thị Mai",
    brideParents: "Ông Đặng Quốc Cường & Bà Bùi Thanh Lan",
    quote:
      "Đi qua bao cung đường gió lạnh, bình yên ấm áp nhất vẫn là khi có em ngồi cạnh mỉm cười dưới hàng thông xanh.",
    story: [
      {
        year: "2021",
        title: "Chiều đầu tiên bên dốc thông",
        content:
          "Gặp nhau thật tình cờ trên cung đường nhỏ ngoại ô. Ánh mắt hiền cùng bông cúc trắng trên tay đã khiến chàng trai vốn ít nói lúng túng mỉm cười suốt cả buổi chiều.",
      },
      {
        year: "2023",
        title: "Những buổi chiều bình yên",
        content:
          "Từ người quen đi đây đi đó một mình, anh bỗng yêu những buổi chiều chậm rãi bên đồi thông, vụng về tết vòng hoa cúc và học cách lắng nghe từng điều nhỏ bé.",
      },
      {
        year: "2026",
        title: "Lời hẹn dưới ánh đèn vàng",
        content:
          "Khi hoàng hôn buông xuống sau rừng thông lặng gió, anh mở chiếc hộp gỗ nhỏ mang theo lời hứa sẽ luôn che chở và đồng hành cùng em trọn chặng đường phía trước.",
      },
    ],
  },
  "vuon-chanh-amalfi": {
    groomName: "Hải Đăng",
    brideName: "Khánh Vy",
    groomFullName: "Nguyễn Hải Đăng",
    brideFullName: "Trần Khánh Vy",
    groomParents: "Ông Nguyễn Minh Quân & Bà Hoàng Thị Lan",
    brideParents: "Ông Trần Văn Nam & Bà Đỗ Thu Hà",
    quote:
      "Giữa nắng vàng và làn gió biển dịu nhẹ, niềm vui lớn nhất vẫn là được nắm tay em đi qua từng mùa rực rỡ.",
    story: [
      {
        year: "2021",
        title: "Buổi chiều bên quầy kem phố biển",
        content:
          "Gặp nhau giữa một chiều đầy nắng, ly kem chanh mát lạnh cùng nụ cười hiền đã biến cuộc trò chuyện đầu tiên thành kỷ niệm cả hai chẳng thể nào quên.",
      },
      {
        year: "2023",
        title: "Mùa nắng ngọt dưới tán chanh",
        content:
          "Những chuyến đi xa cùng nhau luôn rộn ràng tiếng cười. Từ hái quả trong vườn đến dạo bước ven biển, mỗi ngày bên nhau đều nhẹ nhàng và rạng rỡ.",
      },
      {
        year: "2026",
        title: "Lời hẹn hướng ra biển xanh",
        content:
          "Trên ban công ngập ánh sáng buổi sớm, chiếc hộp nhung xanh mở ra mang theo lời hứa sẽ cùng nhau gìn giữ niềm vui nhỏ bé suốt trọn cuộc đời.",
      },
    ],
  },
  "co-do-co-phuc": {
    groomName: "Trọng Nghĩa",
    brideName: "Nhã Uyên",
    groomFullName: "Phạm Trọng Nghĩa",
    brideFullName: "Lê Nhã Uyên",
    groomParents: "Ông Phạm Đức Hòa & Bà Nguyễn Thị Thanh",
    brideParents: "Ông Lê Minh Tâm & Bà Trần Ngọc Mai",
    quote:
      "Duyên lành gặp gỡ giữa mùa sen nở, nguyện cùng nhau đi qua bao mùa mưa nắng yên bình trọn đời.",
    story: [
      {
        year: "2021",
        title: "Đêm thả hoa đăng bên bến đá",
        content:
          "Lần đầu gặp nhau bên bến nước tĩnh lặng lúc chiều muộn, ngọn đèn sen trôi chầm chậm đã giữ lại ấn tượng dịu dàng khó quên giữa hai người.",
      },
      {
        year: "2023",
        title: "Mùa sen dưới hiên nhà rường",
        content:
          "Qua những buổi chiều đọc sách và thưởng trà sen yên ả, cả hai hiểu rằng hạnh phúc lớn nhất chính là được lặng lẽ đồng hành bên nhau.",
      },
      {
        year: "2026",
        title: "Lời đính ước trên cầu gỗ",
        content:
          "Khi ánh nắng cuối ngày nhuộm vàng mặt hồ, chiếc hộp gấm xanh mở ra thay cho lời hẹn thủy chung trọn vẹn một đời gắn bó.",
      },
    ],
  },
  "vuon-tra-anh-dao": {
    groomName: "Tuấn Kiệt",
    brideName: "Mai Chi",
    groomFullName: "Võ Tuấn Kiệt",
    brideFullName: "Đinh Mai Chi",
    groomParents: "Ông Võ Minh Hoàng & Bà Phan Thị Lan",
    brideParents: "Ông Đinh Văn Hải & Bà Ngô Thu Trang",
    quote:
      "Chẳng cần vội vã giữa tháng năm dài, chỉ mong từng mùa hoa nở đều có nhau lặng lẽ kề bên.",
    story: [
      {
        year: "2021",
        title: "Cơn mưa cánh hoa đầu mùa",
        content:
          "Lần đầu gặp nhau dưới mái hiên gỗ ven suối, cơn gió xuân khẽ mang cánh anh đào rơi xuống hiên nhà đã mở đầu cho cuộc trò chuyện dịu dàng khó quên.",
      },
      {
        year: "2023",
        title: "Chiều bình yên ngắm cá koi",
        content:
          "Qua bao ngày bận rộn, điều cả hai mong đợi nhất vẫn là buổi chiều ngồi cạnh nhau bên chén trà ấm, lặng lẽ ngắm mặt hồ gợn nhẹ dưới tán hoa.",
      },
      {
        year: "2026",
        title: "Lời hẹn trên cầu gỗ hoàng hôn",
        content:
          "Khi ánh chiều nhuộm hồng mặt nước, chiếc hộp gỗ nhỏ mở ra cùng lời hứa sẽ luôn trân trọng và gìn giữ bình yên bên nhau trọn vẹn cả đời.",
      },
    ],
  },
  "hop-dong-tron-doi": {
    groomName: "Minh Khôi",
    brideName: "Hà Anh",
    groomFullName: "Nguyễn Minh Khôi",
    brideFullName: "Trần Hà Anh",
    groomParents: "Ông Nguyễn Đức Minh & Bà Lê Thanh Hương",
    brideParents: "Ông Trần Văn Long & Bà Phạm Thị Thảo",
    quote:
      "Không cần điều khoản rườm rà — chỉ cần mỗi ngày thức dậy vẫn chọn đồng hành và cười thật vui cùng nhau.",
    story: [
      {
        year: "2021",
        title: "Ký kết sơ bộ",
        content:
          "Từ một buổi hẹn cà phê tưởng chừng bình thường, hai đứa lỡ nói chuyện tới lúc quán dọn ghế và bắt đầu gửi tin nhắn mỗi tối.",
      },
      {
        year: "2023",
        title: "Thử việc thành công",
        content:
          "Đi qua đủ những chuyến đi xa, deadline chồng chất và vô số lần tranh nhau chọn quán ăn tối, cả hai vẫn chọn ngồi cùng một bàn.",
      },
      {
        year: "2026",
        title: "Chính thức chốt đơn",
        content:
          "Không gia hạn thử việc thêm nữa — tụi mình quyết định đóng dấu trọn đời và rủ toàn bộ hội bạn thân tới làm nhân chứng danh dự.",
      },
    ],
  },
  "wedding-init": {
    groomName: "Đức Anh",
    brideName: "Thanh Thảo",
    groomFullName: "Nguyễn Đức Anh",
    brideFullName: "Lê Thanh Thảo",
    groomParents: "Ông Nguyễn Văn Hùng & Bà Trần Thị Mai",
    brideParents: "Ông Lê Quốc Bảo & Bà Phạm Ngọc Lan",
    quote:
      "Sau đủ những phiên bản nháp và bài kiểm thử, tụi mình sẵn sàng triển khai phiên bản chính thức mang tên mãi mãi.",
    story: [
      {
        year: "2021",
        title: "Khởi tạo nhánh đầu tiên",
        content:
          "Lần đầu bắt chuyện bên góc pantry công ty lúc đang chờ máy cà phê, tưởng chỉ nói vài câu xả stress mà hóa ra kéo dài cả một buổi chiều.",
      },
      {
        year: "2023",
        title: "Vượt qua mọi bài kiểm thử",
        content:
          "Cùng nhau đi qua những mùa chạy deadline khuya, những chuyến du lịch xa và vô số lần góp ý thẳng thắn nhưng luôn tôn trọng lẫn nhau.",
      },
      {
        year: "2026",
        title: "Chính thức triển khai trọn đời",
        content:
          "Quyết định gộp chung một nhánh duy nhất — rất mong hội anh chị em đồng nghiệp và bạn thân cùng tới chứng kiến ngày ra mắt bản chính thức.",
      },
    ],
  },
  "thiep-hong-tulip": {
    groomName: "Mạnh Tường",
    brideName: "Khánh Vy",
    groomFullName: "Trần Mạnh Tường",
    brideFullName: "Lê Khánh Vy",
    groomParents: "Ông Trần Minh Tiến & Bà Nguyễn Thị Hà",
    brideParents: "Ông Lê Văn An & Bà Lê Thị Tú",
    quote:
      "Giữa những mùa hoa dịu dàng nhất, tụi mình chọn nắm tay nhau đi tiếp chặng đường dài thật bình yên.",
    story: [
      {
        year: "2021",
        title: "Lần đầu gặp gỡ",
        content:
          "Một buổi chiều nhẹ nắng tình cờ ngồi chung bàn cà phê, câu chuyện nhỏ kéo dài tới tận khi đèn phố bật sáng.",
      },
      {
        year: "2023",
        title: "Đồng hành qua bốn mùa",
        content:
          "Cùng nhau đi qua những chuyến đi xa, những buổi tối giản dị và luôn là chốn bình yên của nhau.",
      },
      {
        year: "2026",
        title: "Lời hẹn trăm năm",
        content:
          "Giữa sắc hoa dịu dàng và sự chúc phúc của hai gia đình, chúng mình sẵn sàng nắm tay nhau bước sang chương mới.",
      },
    ],
  },
};

DEMO_PRESETS["basic-1"] = DEMO_PRESETS["vuon-o-liu"];
DEMO_PRESETS["bao-hy-co-dien"] = {
  plan: "free",
  heroUrl: "",
  eyebrow: "Thiệp Báo Hỷ",
  heroSubtitle: "Trân trọng kính mời",
  defaultGuestName: "Chị Mai Hương & gia đình",
  thankYouBody:
    "Cảm ơn mọi người vì đã trở thành một phần quan trọng trong ngày đặc biệt của gia đình chúng tôi.",
  content: {
    couple: {
      groomName: "Bá Phong",
      brideName: "Như Quỳnh",
      groomFullName: "Bá Phong",
      brideFullName: "Như Quỳnh",
      groomParents: "",
      brideParents: "",
    },
    date: "2027-01-02T18:00:00+07:00",
    quote:
      "Cảm ơn mọi người vì đã trở thành một phần quan trọng trong ngày đặc biệt của gia đình chúng tôi",
    heroPhotoId: null,
    groomPhotoId: null,
    bridePhotoId: null,
    gift: {
      groomBankName: "",
      groomAccountName: "",
      groomAccountNumber: "",
      brideBankName: "",
      brideAccountName: "",
      brideAccountNumber: "",
    },
  },
};

export function getDemoTemplateData(
  templateId?: TemplateId | string,
): TemplateData {
  const meta = templateId ? getTemplateMeta(templateId) : undefined;
  const newCouple = templateId ? NEW_TEMPLATE_DEMO_COUPLES[templateId] : undefined;

  let preset: DemoPreset;
  let resolvedKey = "vuon-o-liu";

  if (templateId && DEMO_PRESETS[templateId]) {
    resolvedKey = templateId;
    preset = DEMO_PRESETS[templateId];
  } else if (newCouple && meta) {
    resolvedKey = meta.id;
    preset = {
      plan: meta.plan ?? "free",
      heroUrl: "/photos/hero2.webp",
      eyebrow: "Thiệp mời tham dự lễ cưới",
      heroSubtitle: "Hân hạnh đón tiếp trong ngày chung đôi",
      defaultGuestName: "Quý Khách Quý Mến",
      thankYouBody: `Cảm ơn sự yêu thương, hiện diện và chúc phúc của mọi người dành cho ${newCouple.groomName} & ${newCouple.brideName}.`,
      content: {
        couple: {
          groomName: newCouple.groomName,
          brideName: newCouple.brideName,
          ...(newCouple.groomSaintName ? { groomSaintName: newCouple.groomSaintName } : {}),
          ...(newCouple.brideSaintName ? { brideSaintName: newCouple.brideSaintName } : {}),
          groomFullName: newCouple.groomFullName,
          brideFullName: newCouple.brideFullName,
          groomParents: newCouple.groomParents || "Ông Nguyễn Minh Quân & Bà Trần Thu Hà",
          brideParents: newCouple.brideParents || "Ông Lê Hoàng Nam & Bà Phạm Ngọc Mai",
        },
        date: "2027-03-20T10:00:00+07:00",
        quote:
          newCouple.quote ||
          "Giữa muôn ngàn ngã rẽ của cuộc đời, điều bình yên nhất là hai ta chọn đi cùng nhau tới suốt chặng đường sau.",
        ...(newCouple.story ? { story: newCouple.story } : {}),
        heroPhotoId: "demo-hero",
        groomPhotoId: "demo-groom",
        bridePhotoId: "demo-bride",
        gift: {
          groomBankName: "",
          groomAccountName: "",
          groomAccountNumber: "",
          brideBankName: "",
          brideAccountName: "",
          brideAccountNumber: "",
        },
      },
    };
  } else {
    preset = DEMO_PRESETS["vuon-o-liu"];
  }

  const isHongKong =
    meta?.category === "hongkong" ||
    resolvedKey === "ban-sac-huong-cang" ||
    resolvedKey === "cuu-long-hy-yen" ||
    resolvedKey === "da-anh-huong-cang" ||
    resolvedKey === "hao-quang-huong-cang" ||
    resolvedKey === "huong-cang-dem-neon";

  const isSenNgoc =
    resolvedKey === "sen-ngoc-tram-nam" || templateId === "sen-ngoc-tram-nam";

  const isPureTypoNoAlbum = PURE_TYPO_NO_ALBUM_IDS.has(resolvedKey);
  const photoSet = resolveDemoPhotoSet(resolvedKey, isHongKong, isSenNgoc);
  preset = {
    ...preset,
    heroUrl: isPureTypoNoAlbum ? "" : photoSet.heroUrl,
    ...(isSenNgoc ? { plan: "pro" } : {}),
  };

  const portraitsSource = isPureTypoNoAlbum ? [] : photoSet.portraits;
  const gallerySource = isPureTypoNoAlbum ? [] : photoSet.gallery;

  const uniqueGalleryPhotos = gallerySource.filter(
    (p) => p.url !== preset.heroUrl,
  );

  const photos: WeddingPhoto[] = isPureTypoNoAlbum
    ? [...DEMO_GIFT_QR_PHOTOS]
    : [
        { id: "demo-hero", kind: "banner", url: preset.heroUrl, position: 0 },
        ...portraitsSource,
        ...DEMO_GIFT_QR_PHOTOS,
        ...uniqueGalleryPhotos,
      ];

  const effectivePlan: WeddingPlan = isSenNgoc ? "pro" : preset.plan;
  const demoSectionOrder =
    effectivePlan === "free"
      ? CANONICAL_SECTION_ORDER.filter((key) => key !== "story" && key !== "albumQr")
      : [...CANONICAL_SECTION_ORDER];

  const isCrimson = resolvedKey === "hy-sac-son-vang";
  const isAviation = resolvedKey === "chuyen-bay-tram-nam";
  const isBaoHyCoDien = resolvedKey === "bao-hy-co-dien";
  const isCatholic = CATHOLIC_TEMPLATE_IDS.has(resolvedKey);
  const resolvedEvents = isBaoHyCoDien
    ? BAO_HY_CO_DIEN_EVENTS
    : isSenNgoc
      ? SEN_NGOC_EVENTS
      : isCatholic
        ? CATHOLIC_DEMO_EVENTS
        : isAviation
          ? AVIATION_DEMO_EVENTS
          : isCrimson
            ? CRIMSON_DEMO_EVENTS
            : DEMO_EVENTS;

  const resolvedContent = isPureTypoNoAlbum
    ? {
        ...preset.content,
        heroPhotoId: null,
        groomPhotoId: null,
        bridePhotoId: null,
        hiddenSections: ["album"],
        sectionOrder: demoSectionOrder,
      }
    : {
        ...preset.content,
        sectionOrder: demoSectionOrder,
      };

  return toTemplateData({
    weddingSlug: effectivePlan !== "free" ? `demo-${resolvedKey}` : undefined,
    templateId: resolvedKey,
    plan: effectivePlan,
    content: resolvedContent,
    events: resolvedEvents,
    photos,
    musicOverrides: meta?.defaultMusic,
    uiOverrides: {
      eyebrow: preset.eyebrow,
      heroSubtitle: preset.heroSubtitle,
      defaultGuestName: preset.defaultGuestName,
      thankYouBody: preset.thankYouBody,
    },
  });
}
