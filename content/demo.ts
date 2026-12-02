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
    startsAt: "2031-07-15T09:30:00+07:00",
    lunarDate: "26 tháng 05 năm Tân Hợi",
    venueName: "Hôn lễ được cử hành tại",
    venueAddress: "Tư Gia Nhà Trai",
    mapEmbedUrl: null,
    mapDirectionsUrl: "https://www.google.com/maps/search/?api=1&query=Tu+Gia+Nha+Trai",
    position: 0,
  },
  {
    id: "sn-event-2",
    title: "Lễ Vu Quy",
    startsAt: "2031-07-15T09:30:00+07:00",
    lunarDate: "26 tháng 05 năm Tân Hợi",
    venueName: "Hôn lễ được cử hành tại",
    venueAddress: "Tư Gia Nhà Gái",
    mapEmbedUrl: null,
    mapDirectionsUrl: "https://www.google.com/maps/search/?api=1&query=Tu+Gia+Nha+Gai",
    position: 1,
  },
];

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
        groomParents: "Ông Nguyễn Văn Tèo\nBà Nguyễn Thị Nở\n1900 Ao Đôi, Bình Hưng Hòa, TP. HCM",
        brideParents: "Ông Đỗ Văn Tý\nBà Nguyễn Thị Mùi\n50 Đinh Tiên Hoàng, Hàng Buồm, Hà Nội",
      },
      date: "2036-11-25T09:30:00+07:00",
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
    groomFullName: string;
    brideFullName: string;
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
};

DEMO_PRESETS["basic-1"] = DEMO_PRESETS["vuon-o-liu"];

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
      thankYouBody: `Cảm ơn sự yêu thương, hiện diện và chúc phúc của bạn dành cho ${newCouple.groomName} & ${newCouple.brideName}.`,
      content: {
        couple: {
          groomName: newCouple.groomName,
          brideName: newCouple.brideName,
          groomFullName: newCouple.groomFullName,
          brideFullName: newCouple.brideFullName,
          groomParents: "Ông Nguyễn Văn A & Bà Trần Thị B",
          brideParents: "Ông Lê Văn C & Bà Phạm Thị D",
        },
        date: "2027-03-20T10:00:00+07:00",
        quote:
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

  const photoSet = resolveDemoPhotoSet(resolvedKey, isHongKong, isSenNgoc);
  preset = {
    ...preset,
    heroUrl: photoSet.heroUrl,
    ...(isSenNgoc ? { plan: "pro" } : {}),
  };

  const portraitsSource = photoSet.portraits;
  const gallerySource = photoSet.gallery;

  const uniqueGalleryPhotos = gallerySource.filter(
    (p) => p.url !== preset.heroUrl,
  );

  const photos: WeddingPhoto[] = [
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

  return toTemplateData({
    weddingSlug: effectivePlan !== "free" ? `demo-${resolvedKey}` : undefined,
    templateId: resolvedKey,
    plan: effectivePlan,
    content: {
      ...preset.content,
      sectionOrder: demoSectionOrder,
    },
    events: isSenNgoc ? SEN_NGOC_EVENTS : DEMO_EVENTS,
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
