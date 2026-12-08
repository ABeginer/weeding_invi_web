import type { WeddingPlan } from "@/lib/types";

/**
 * Nguồn duy nhất cho danh sách tính năng hiển thị trong popup mẫu thiệp.
 * Giá trị khớp `config/pricing.ts`; tính năng chưa chạy được đánh dấu
 * `comingSoon` để popup hiện nhãn "Sắp có" thay vì hứa hẹn sai.
 */
export interface TemplateFeature {
  id: string;
  label: string;
  comingSoon?: boolean;
}

export const BASE_FEATURES: TemplateFeature[] = [
  { id: "guest-link", label: "Link thiệp riêng cho từng khách" },
  { id: "rsvp", label: "Xác nhận tham dự (RSVP)" },
  { id: "wishes", label: "Sổ lưu bút lời chúc" },
  { id: "schedule", label: "Lịch trình ngày cưới" },
  { id: "map", label: "Bản đồ Google Maps và chỉ đường" },
  { id: "music", label: "Nhạc nền" },
  { id: "gallery", label: "Thư viện ảnh" },
];

const PRO_FEATURES: TemplateFeature[] = [
  { id: "photos-hd", label: "50 ảnh HD trên thiệp" },
  { id: "album-30", label: "Album QR cho khách (30 ảnh)" },
  { id: "music-upload", label: "Tải nhạc MP3 riêng" },
  { id: "excel", label: "Xuất danh sách khách ra Excel", comingSoon: true },
  { id: "gift-qr", label: "Mừng cưới VietQR tự động" },
  { id: "no-logo", label: "Không hiển thị logo" },
  { id: "retention-2y", label: "Lưu trữ 2 năm" },
];

const VIP_FEATURES: TemplateFeature[] = PRO_FEATURES.map((feature) => {
  if (feature.id === "photos-hd") {
    return { ...feature, label: "100 ảnh HD trên thiệp" };
  }
  if (feature.id === "album-30") {
    return { ...feature, id: "album-300", label: "Album QR cho khách (300 ảnh)" };
  }
  if (feature.id === "retention-2y") {
    return { ...feature, id: "retention-3y", label: "Lưu trữ 3 năm" };
  }
  return feature;
});

const EXTRA_FEATURES: Record<string, TemplateFeature> = {
  "ritual-an-hoi": { id: "ritual-an-hoi", label: "Bố cục riêng cho Lễ Ăn Hỏi" },
  "ritual-gia-tien": { id: "ritual-gia-tien", label: "Bố cục riêng cho Lễ Gia Tiên" },
  "signature-sfx": { id: "signature-sfx", label: "Âm thanh mở thiệp riêng theo chủ đề" },
  "sfx-harp-fan": {
    id: "sfx-harp-fan",
    label: "Mở quạt xếp 60fps & âm thanh đàn hạc độc bản",
  },
  "sfx-lotus-envelope": {
    id: "sfx-lotus-envelope",
    label: "Bìa phong bì xanh rêu dấu sáp vàng & âm thanh đàn tranh ngũ cung",
  },
  "sfx-vintage-envelope": {
    id: "sfx-vintage-envelope",
    label: "Bìa phong thư 3D tháo dây gai, bẻ dấu sáp & âm thanh cổ điển độc bản",
  },
  "amber-envelope-glide": {
    id: "amber-envelope-glide",
    label: "Bìa mật thư nâu Espresso mở 3D lướt lên Hero & trượt ảnh uyên ương 60fps",
  },
  "sfx-amber-letter": {
    id: "sfx-amber-letter",
    label: "Âm thanh Châu Âu cổ điển tách sáp đồng, Felt Piano & Cello trầm ấm",
  },
  "amber-parcel-gift": {
    id: "amber-parcel-gift",
    label: "Bưu kiện sáp đồng 3 trạng thái & hòa âm cổ điển Amaj7",
  },
  "diary-tape-fall-cover": {
    id: "diary-tape-fall-cover",
    label: "Mở bìa bung băng keo, tờ giấy rơi xoay 3D trong gió cuộn lộ mặt sau Hero",
  },
  "washi-tape-reveal": {
    id: "washi-tape-reveal",
    label: "Hiệu ứng dán băng keo Washi cuộn ép lên mép từng khung ảnh khi cuộn trang",
  },
  "story-paper-pull": {
    id: "story-paper-pull",
    label: "Chồng giấy \"Chuyện Chúng Mình\" kéo lật từng trang kèm nút kéo lại từ đầu",
  },
  "sfx-diary-scrapbook": {
    id: "sfx-diary-scrapbook",
    label: "Âm thanh ASMR tách băng dính, tiếng \"pực\", gió cuộn giấy rơi & lật trang",
  },
  "tear-calendar": {
    id: "tear-calendar",
    label: "Xé tờ lịch giấy tương tác & đóng dấu mộc bưu điện tiết lộ ngày cưới",
  },
  "polaroid-flip-3d": {
    id: "polaroid-flip-3d",
    label: "Lật ảnh Polaroid chân dung 3D viết tay cô dâu & chú rể",
  },
  "sfx-cinema-clapper": {
    id: "sfx-cinema-clapper",
    label: "Bìa bảng clapperboard 35mm & âm thanh màn trập rạp phim",
  },
  "sfx-kowloon-doors": {
    id: "sfx-kowloon-doors",
    label: "Mở cửa đôi VIP Cửu Long & quân mạt chược Song Hỷ 3D",
  },
  "sfx-cinema-ticket": {
    id: "sfx-cinema-ticket",
    label: "Nghi thức xé vé vào rạp & kéo màn chiếu điện ảnh",
  },
  "sfx-artdeco-doors": {
    id: "sfx-artdeco-doors",
    label: "Mở cửa đôi Art Deco & âm thanh chào mừng điện ảnh",
  },
  "sfx-neon-vhs": {
    id: "sfx-neon-vhs",
    label: "Bìa máy phát VHS cổ điển & hiệu ứng CRT neon",
  },
  "scratch-moonlight": {
    id: "scratch-moonlight",
    label: "Thẻ cào ánh trăng tương tác tiết lộ ngày cưới",
  },
  "scratch-gold-24k": {
    id: "scratch-gold-24k",
    label: "Thẻ cào nhũ vàng 24K tiết lộ ngày cưới",
  },
  "scratch-date": { id: "scratch-date", label: "Thẻ cào nhũ tương tác tiết lộ ngày cưới" },
  "flip-cards-3d": { id: "flip-cards-3d", label: "Lật thẻ chân dung 3D cô dâu & chú rể" },
  "flip-cards-3d-poker": {
    id: "flip-cards-3d-poker",
    label: "Lật thẻ bài 3D hồ sơ K♥ & Q♥",
  },
  "flip-cards-3d-hk": {
    id: "flip-cards-3d-hk",
    label: "Lật thẻ nhân vật 3D phong cách điện ảnh",
  },
  "story-film-35mm": { id: "story-film-35mm", label: "Chuyện chúng mình kiểu cuộn phim 35mm" },
  "story-lotus": {
    id: "story-lotus",
    label: "Chuyện chúng mình kể lại hành trình yêu thương",
  },
  "story-journal": {
    id: "story-journal",
    label: "Chuyện chúng mình dạng nhật ký lưu bút cổ điển",
  },
  "cinema-timeline": { id: "cinema-timeline", label: "Kịch bản đêm tiệc theo mốc giờ điện ảnh" },
  "polaroid-scrapbook": {
    id: "polaroid-scrapbook",
    label: "Khung ảnh Polaroid, giấy xé thủ công & hộp quà giấy kraft",
  },
  "gift-enamel-casket": {
    id: "gift-enamel-casket",
    label: "Rương sính lễ lưu ly mở nắp 3 trạng thái",
  },
  "gift-lotus-box": {
    id: "gift-lotus-box",
    label: "Hộp mừng cưới hoa sen Song Hỷ tương tác 3 trạng thái",
  },
  "gift-briefcase": {
    id: "gift-briefcase",
    label: "Vali đen khóa vàng mở 3 trạng thái",
  },
  "dawn-tracing-curtain": {
    id: "dawn-tracing-curtain",
    label: "Bìa giấy can mờ nhìn thấu ảnh cưới & tháo dải lụa hai hướng 60fps",
  },
  "sfx-dawn-silk": {
    id: "sfx-dawn-silk",
    label: "Âm thanh ban mai thuần Web Audio: tách sáp ngọc trai, trượt lụa & Piano/Harp",
  },
  "story-editorial-lookbook": {
    id: "story-editorial-lookbook",
    label: "Chồng thẻ Lookbook \"Chuyện Chúng Mình\" lật trang 01–03 tương tác",
  },
  "calendar-ink-circle": {
    id: "calendar-ink-circle",
    label: "Lịch vẽ vòng mực đóng dấu sáp ngọc trai & bộ thẻ vải Dresscode xếp quạt",
  },
  "dawn-gift-box": {
    id: "dawn-gift-box",
    label: "Hộp quà bông lụa 3 trạng thái & hòa âm ban mai",
  },
  "sunlit-torn-cover": {
    id: "sunlit-torn-cover",
    label: "Xé răng cưa dải giấy matte & quét mành nắng mở Hero Photobook 60fps",
  },
  "sfx-sunlit-matte": {
    id: "sfx-sunlit-matte",
    label: "Âm thanh Pure Foley: xé giấy matte giòn êm & hợp âm piano nắng chiều",
  },
  "story-photobook-flip": {
    id: "story-photobook-flip",
    label: "Sách ảnh \"Chuyện Chúng Mình\" lật trang 3D theo trục gáy & Album Lookbook",
  },
  "calendar-note-tear": {
    id: "calendar-note-tear",
    label: "Lịch bàn chạm khoanh vòng bút mực vẽ tay bung mẩu giấy xé lịch trình",
  },
  "sunlit-gift-box": {
    id: "sunlit-gift-box",
    label: "Hộp quà Ivory nơ vải lanh 3 trạng thái & hòa âm nắng ấm",
  },
  "clear-day-stationery-cover": {
    id: "clear-day-stationery-cover",
    label: "Mở phong bì thư cotton 2 pha WebKit trên bàn hoa linh lan & rút ảnh Photobooth",
  },
  "sfx-clear-day-stationery": {
    id: "sfx-clear-day-stationery",
    label: "Âm thanh Pure Foley: chạm sáp olive, rút lụa, mở phong bì & hợp âm Piano",
  },
  "story-postcard-flip-3d": {
    id: "story-postcard-flip-3d",
    label: "Bưu thiếp lật 3D có tem hoa linh lan, dấu bưu điện & dải ảnh 4-Cut Photobooth",
  },
  "calendar-olive-stamp": {
    id: "calendar-olive-stamp",
    label: "Lịch đa tháng tự tay chạm đóng dấu sáp olive lưu kỷ niệm ngày cưới",
  },
  "clear-day-gift-box": {
    id: "clear-day-gift-box",
    label: "Hộp quà giấy cotton thắt nơ nhành olive 3 trạng thái",
  },
  "archive-folder-unfold": {
    id: "archive-folder-unfold",
    label: "Đóng dấu mộc mở bìa hồ sơ lưu trữ & lật tờ giấy can 4 pha 60fps",
  },
  "sfx-archive-folder": {
    id: "sfx-archive-folder",
    label: "Âm thanh Pure Foley: đóng dấu cao su, mở bìa kraft, lật giấy can & Piano tối giản",
  },
  "archive-ticket-tear": {
    id: "archive-ticket-tear",
    label: "Vé triển lãm có cuống xé soát vé đóng dấu \"ĐÃ LƯU\" & hồ sơ kỷ vật 4 ngăn",
  },
  "archive-stamp-contactsheet": {
    id: "archive-stamp-contactsheet",
    label: "Lịch đa tháng tự chạm đóng dấu mộc #895E5A & dải phim Contact Sheet 35mm",
  },
  "archive-memory-box": {
    id: "archive-memory-box",
    label: "Hộp Memory Box dây cotton 3 trạng thái & hòa âm ấm nhẹ",
  },
  "memory-journal-cover": {
    id: "memory-journal-cover",
    label: "Mở bìa cuốn sổ kraft buộc dây gai bản lề trái 60fps",
  },
  "sfx-memory-journal": {
    id: "sfx-memory-journal",
    label: "Âm thanh Pure Foley: chạm bìa kraft, giở trang sổ tay & Guitar/Piano mộc mạc",
  },
  "memory-hero-lift-story": {
    id: "memory-hero-lift-story",
    label: "Nhấc ảnh góc dán cổ xem lời nhắn giấu dưới sổ & mở mẩu giấy xé \"Chuyện Chúng Mình\"",
  },
  "memory-calendar-heart": {
    id: "memory-calendar-heart",
    label: "Lịch giấy xé tự chạm vẽ trái tim mực đỏ gạch & 5 mảnh màu trang phục xé tay",
  },
  "memory-gift-envelope": {
    id: "memory-gift-envelope",
    label: "Phong bì quà handmade dấu sáp trái tim đỏ gạch mở nắp 3 trạng thái",
  },
  "diary-polaroid-cover": {
    id: "diary-polaroid-cover",
    label: "Bìa nhật ký Polaroid gáy sổ còng & nghi thức lật trang 4 pha 60fps",
  },
  "sfx-diary-polaroid": {
    id: "sfx-diary-polaroid",
    label: "Âm thanh Pure Foley: màn trập máy film, lật trang nhật ký & hợp âm Kalimba",
  },
  "diary-hero-flip-3d": {
    id: "diary-hero-flip-3d",
    label: "Polaroid Hero lật 3D đọc thư tay mặt sau & \"Chuyện Chúng Mình\" bóc băng keo Washi",
  },
  "diary-calendar-pencil": {
    id: "diary-calendar-pencil",
    label: "Lịch dán Washi chạm tự khoanh bút chì hồng đất & 5 dải băng keo trang phục",
  },
  "diary-cotton-giftbox": {
    id: "diary-cotton-giftbox",
    label: "Hộp quà giấy Kraft thắt dây cotton 3 trạng thái",
  },
  "harvest-linen-cover": {
    id: "harvest-linen-cover",
    label: "Bìa collage vải linen & ren cotton trượt mở 2 dải ren 60fps",
  },
  "sfx-harvest-linen": {
    id: "sfx-harvest-linen",
    label: "Âm thanh Pure Foley: tháo dây gai, vải lanh xào xạc & hòa âm mộc mạc",
  },
  "harvest-clothespin-story": {
    id: "harvest-clothespin-story",
    label: "Ảnh Hero kẹp gỗ hé thiệp lời mời & \"Chuyện Chúng Mình\" dây phơi kéo giấy xé",
  },
  "harvest-calendar-wheat": {
    id: "harvest-calendar-wheat",
    label: "Lịch cũ tự chạm vẽ trái tim nhánh lúa đỏ gạch & 5 mảnh vải cắt răng cưa thợ may",
  },
  "harvest-gift-pouch": {
    id: "harvest-gift-pouch",
    label: "Túi quà giấy Kraft buộc dây gai & dấu sáp đỏ gạch 3 trạng thái",
  },
  "boarding-pass-cover": {
    id: "boarding-pass-cover",
    label: "Cửa sổ khoang máy bay với mây trôi, dập dìu & zoom xuyên kính 60fps",
  },
  "sfx-boarding-pass": {
    id: "sfx-boarding-pass",
    label: "Âm thanh Pure Foley: trượt mở màn chắn, đóng mộc hộ chiếu & chuông khoang bay",
  },
  "flight-scroll-map": {
    id: "flight-scroll-map",
    label: "Đồng hồ Split-Flap đếm ngược sân bay & trục đường bay lịch trình",
  },
  "luggage-tag-story": {
    id: "luggage-tag-story",
    label: "Sổ hộ chiếu \"Chuyện Chúng Mình\" đóng dấu visa & ảnh cưới ô cửa sổ khoang bay",
  },
  "aviation-gift-pouch": {
    id: "aviation-gift-pouch",
    label: "Thẻ hành lý da xanh navy mừng hỷ sự & hòa âm khoang Hạng Nhất",
  },
  "broadsheet-cover-3d": {
    id: "broadsheet-cover-3d",
    label: "Bẻ dấu sáp niêm phong trải mở tờ nhật báo gấp ngang 3D 60fps",
  },
  "sfx-broadsheet-press": {
    id: "sfx-broadsheet-press",
    label: "Âm thanh Pure Foley: tách sáp niêm phong, giở trang báo & đóng mộc bưu điện",
  },
  "newspaper-clipping-story": {
    id: "newspaper-clipping-story",
    label: "Phóng sự \"Chuyện Chúng Mình\" chạm lật trang & tem thuần Việt",
  },
  "press-calendar-stamp": {
    id: "press-calendar-stamp",
    label: "Lịch báo chí tự chạm đóng mộc bưu điện & ảnh phóng sự dán băng keo",
  },
  "press-gift-parcel": {
    id: "press-gift-parcel",
    label: "Bưu kiện báo cột dây mở 3 trạng thái & hòa âm cổ điển",
  },
  "pastel-chibi-envelope": {
    id: "pastel-chibi-envelope",
    label: "Phong bì 4 lớp kẹp thiệp thật & mở nắp 2 pha WebKit lộ cặp đôi Chibi",
  },
  "sfx-pastel-chibi": {
    id: "sfx-pastel-chibi",
    label: "Âm thanh Pure Foley: bẻ dấu sáp tim, rút thiệp & hộp nhạc pastel",
  },
  "chibi-timeline-stickers": {
    id: "chibi-timeline-stickers",
    label: "3 sticker Chibi minh họa lịch trình & lịch vẽ trái tim màu nước",
  },
  "chibi-story-gift": {
    id: "chibi-story-gift",
    label: "Thẻ kỷ niệm lật 3D & hộp quà nơ hồng 3 trạng thái",
  },
  "swiss-calendar-cover": {
    id: "swiss-calendar-cover",
    label: "Xé tờ lịch giấy răng cưa 60fps & đóng dấu mộc đỏ thuần Việt",
  },
  "sfx-swiss-calendar": {
    id: "sfx-swiss-calendar",
    label: "Âm thanh Pure Foley: xé răng cưa tờ lịch sắc nét & đóng mộc cao su",
  },
  "swiss-index-story": {
    id: "swiss-index-story",
    label: "Chồng thẻ chỉ mục Thụy Sĩ chạm xé từng trang Chuyện Chúng Mình",
  },
  "calendar-red-marker": {
    id: "calendar-red-marker",
    label: "Lịch tháng bút lông đỏ tương tác & hộp mừng cưới 3 trạng thái",
  },
  "vellum-sketch-cover": {
    id: "vellum-sketch-cover",
    label: "Hai cánh giấy can mờ 3D tách mở lộ tranh phác thảo vẽ nét bút chì 60fps",
  },
  "sfx-vellum-sketch": {
    id: "sfx-vellum-sketch",
    label: "Âm thanh Pure Foley: lướt giấy can, nét bút phác & hộp nhạc ban mai",
  },
  "sketchbook-story": {
    id: "sketchbook-story",
    label: "Sổ phác thảo Chuyện Chúng Mình lật trang mỹ thuật 01 / 04",
  },
  "pencil-circle-calendar": {
    id: "pencil-circle-calendar",
    label: "Lịch tháng khoanh nét bút chì tương tác & phong thư mừng cưới dây mảnh",
  },
  "crimson-brocade-cover": {
    id: "crimson-brocade-cover",
    label: "Đôi cánh gấm nhung đỏ 3D mở ấn Song Hỷ vàng đồng kèm dải ánh kim",
  },
  "sfx-crimson-brocade": {
    id: "sfx-crimson-brocade",
    label: "Âm thanh Pure Foley: mở cửa gấm, đàn tranh ngũ cung & hộp sơn mài đỏ",
  },
  "elder-friendly-type": {
    id: "elder-friendly-type",
    label: "Bố cục chữ lớn 16–17px, tương phản cao & nút bấm 48px thân thiện người lớn tuổi",
  },
  "lunar-solar-calendar": {
    id: "lunar-solar-calendar",
    label: "Lịch Âm – Dương song hành chạm đóng ấn Song Hỷ & Hồi ức gia đình",
  },
  "gothic-cathedral-doors": {
    id: "gothic-cathedral-doors",
    label: "Cánh cửa vòm Gothic 3D mở đón ánh nắng mai rọi khung ảnh thánh đường",
  },
  "sfx-gothic-cathedral": {
    id: "sfx-gothic-cathedral",
    label: "Âm thanh Pure Foley: cửa gỗ nhà thờ, chuông ngân & đàn ống nguyện đường",
  },
  "catholic-mass-split": {
    id: "catholic-mass-split",
    label: "Tách bạch Thánh Lễ Hôn Phối tại nhà thờ & Tiệc chung vui kèm Tên Thánh",
  },
  "cathedral-book-story": {
    id: "cathedral-book-story",
    label: "Trang Sách Kỷ Niệm Chuyện Chúng Mình & hộp quà trắng ngà khóa vàng",
  },
  "lily-silk-ribbon-cover": {
    id: "lily-silk-ribbon-cover",
    label: "Tháo dải ruy băng lụa thiên thanh & cánh hoa huệ trắng trôi nhẹ 60fps",
  },
  "sfx-lily-silk": {
    id: "sfx-lily-silk",
    label: "Âm thanh Pure Foley: tháo nơ lụa, nét cọ màu nước & hợp âm piano thánh ca",
  },
  "watercolor-postcard-story": {
    id: "watercolor-postcard-story",
    label: "Bưu thiếp màu nước lật 3D WebKit & lịch tháng tự vẽ vòng xanh thiên thanh",
  },
  "lily-satin-gift": {
    id: "lily-satin-gift",
    label: "Hộp quà lụa xanh thắt nơ 3 trạng thái & lịch sử Thánh lễ song song",
  },
  "chapel-candle-cover": {
    id: "chapel-candle-cover",
    label: "Trượt tháo đai giấy nâu gỗ, lật bìa cổ ấm & bừng sáng ánh nến giáo đường",
  },
  "sfx-chapel-candle": {
    id: "sfx-chapel-candle",
    label: "Âm thanh Pure Foley: trượt đai giấy, bật lửa nến sáp & hợp âm acoustic ấm",
  },
  "candle-journal-story": {
    id: "candle-journal-story",
    label: "Nhật ký nguyện đường ánh nến dịu, lịch đóng dấu đồng & hộp gỗ sáp đồng",
  },
  "chapel-wood-arch": {
    id: "chapel-wood-arch",
    label: "Tranh khắc gỗ nhà nguyện cổ & khung vòm nhánh ô liu bông lúa mì",
  },
  "cotton-book-cover": {
    id: "cotton-book-cover",
    label: "Bìa sách giấy cotton lật mở 3D bản lề trái & nét Thánh Giá ánh sáng 60fps",
  },
  "sfx-cotton-minimal": {
    id: "sfx-cotton-minimal",
    label: "Âm thanh Pure Foley: gáy sách cotton dày, chuông ngân & phong thư dập nổi",
  },
  "swiss-lookbook-story": {
    id: "swiss-lookbook-story",
    label: "Lookbook Chuyện Chúng Mình đánh số trang 01 — 04 & lịch vòng cát ấm",
  },
  "cotton-pure-minimal": {
    id: "cotton-pure-minimal",
    label: "Kiến trúc Pure Minimalism khoảng trắng tinh tế & phân tách Thánh lễ – Tiệc",
  },
};

export interface TemplateFeatureGroups {
  base: TemplateFeature[];
  advanced: TemplateFeature[];
  extras: TemplateFeature[];
}

export function getTemplateFeatures(
  plan: WeddingPlan,
  extraFeatureIds?: string[],
): TemplateFeatureGroups {
  const advanced =
    plan === "vip" ? VIP_FEATURES : plan === "pro" ? PRO_FEATURES : [];
  const extras = (extraFeatureIds ?? [])
    .map((id) => EXTRA_FEATURES[id])
    .filter((feature): feature is TemplateFeature => Boolean(feature));

  return { base: BASE_FEATURES, advanced, extras };
}

export const PLAN_LABELS: Record<WeddingPlan, string> = {
  free: "Miễn phí",
  pro: "Standard",
  vip: "Pro",
};
