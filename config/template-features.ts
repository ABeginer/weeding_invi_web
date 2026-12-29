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
  { id: "rsvp", label: "Xác nhận tham dự trực tuyến" },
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
  { id: "excel", label: "Xuất danh sách khách ra Excel" },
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
    label: "Mở quạt xếp mượt mà & âm thanh đàn hạc độc bản",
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
    label: "Bìa mật thư nâu Espresso mở 3D lướt lên ảnh cưới & trượt ảnh uyên ương mượt mà",
  },
  "sfx-amber-letter": {
    id: "sfx-amber-letter",
    label: "Âm thanh Châu Âu cổ điển tách sáp đồng, dương cầm & cello trầm ấm",
  },
  "amber-parcel-gift": {
    id: "amber-parcel-gift",
    label: "Bưu kiện sáp đồng 3 trạng thái & giai điệu cổ điển ấm áp",
  },
  "diary-tape-fall-cover": {
    id: "diary-tape-fall-cover",
    label: "Mở bìa bung băng keo, tờ giấy rơi xoay 3D trong gió hé mở ảnh cưới",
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
    label: "Âm thanh chân thực tách băng dính, tiếng gió cuộn giấy rơi & lật trang",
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
    label: "Bìa máy phát băng cổ điển & hiệu ứng ánh đèn neon hoài niệm",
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
    label: "Bìa giấy can mờ nhìn thấu ảnh cưới & tháo dải lụa hai hướng mượt mà",
  },
  "sfx-dawn-silk": {
    id: "sfx-dawn-silk",
    label: "Âm thanh ban mai sống động: tách sáp ngọc trai, trượt lụa & tiếng đàn dịu êm",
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
    label: "Xé răng cưa dải giấy mờ & quét mành nắng mở trang ảnh cưới",
  },
  "sfx-sunlit-matte": {
    id: "sfx-sunlit-matte",
    label: "Âm thanh chân thực: xé giấy giòn êm & hợp âm piano nắng chiều",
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
    label: "Mở phong bì thư giấy cotton trên bàn hoa linh lan & rút dải ảnh kỷ niệm",
  },
  "sfx-clear-day-stationery": {
    id: "sfx-clear-day-stationery",
    label: "Âm thanh chân thực: chạm sáp olive, rút lụa, mở phong bì & tiếng piano",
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
    label: "Đóng dấu mộc mở bìa hồ sơ lưu trữ & lật tờ giấy can mượt mà",
  },
  "sfx-archive-folder": {
    id: "sfx-archive-folder",
    label: "Âm thanh chân thực: đóng dấu mộc, mở bìa giấy kraft, lật giấy can & piano tối giản",
  },
  "archive-ticket-tear": {
    id: "archive-ticket-tear",
    label: "Vé triển lãm có cuống xé soát vé đóng dấu \"ĐÃ LƯU\" & hồ sơ kỷ vật 4 ngăn",
  },
  "archive-stamp-contactsheet": {
    id: "archive-stamp-contactsheet",
    label: "Lịch đa tháng tự chạm đóng dấu mộc nâu trầm & dải ảnh phim cổ điển",
  },
  "archive-memory-box": {
    id: "archive-memory-box",
    label: "Hộp kỷ vật buộc dây cotton 3 trạng thái & giai điệu ấm nhẹ",
  },
  "memory-journal-cover": {
    id: "memory-journal-cover",
    label: "Mở bìa cuốn sổ giấy kraft buộc dây gai bản lề trái mượt mà",
  },
  "sfx-memory-journal": {
    id: "sfx-memory-journal",
    label: "Âm thanh chân thực: chạm bìa kraft, giở trang sổ tay & giai điệu acoustic mộc mạc",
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
    label: "Bìa nhật ký ảnh Polaroid gáy sổ còng & nghi thức lật trang mượt mà",
  },
  "sfx-diary-polaroid": {
    id: "sfx-diary-polaroid",
    label: "Âm thanh chân thực: màn trập máy ảnh, lật trang nhật ký & giai điệu êm dịu",
  },
  "diary-hero-flip-3d": {
    id: "diary-hero-flip-3d",
    label: "Ảnh cưới Polaroid lật 3D đọc thư tay mặt sau & \"Chuyện Chúng Mình\" bóc băng keo",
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
    label: "Bìa vải linen & ren cotton trượt mở hai dải ren mượt mà",
  },
  "sfx-harvest-linen": {
    id: "sfx-harvest-linen",
    label: "Âm thanh chân thực: tháo dây gai, vải lanh xào xạc & giai điệu mộc mạc",
  },
  "harvest-clothespin-story": {
    id: "harvest-clothespin-story",
    label: "Ảnh cưới kẹp gỗ hé thiệp lời mời & \"Chuyện Chúng Mình\" dây phơi kéo giấy xé",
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
    label: "Cửa sổ khoang máy bay với mây trôi dịu nhẹ & mở xuyên khung kính",
  },
  "sfx-boarding-pass": {
    id: "sfx-boarding-pass",
    label: "Âm thanh chân thực: trượt mở màn chắn, đóng mộc hộ chiếu & chuông khoang bay",
  },
  "flight-scroll-map": {
    id: "flight-scroll-map",
    label: "Đồng hồ bảng lật sân bay đếm ngược & trục đường bay lịch trình",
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
    label: "Bẻ dấu sáp niêm phong trải mở tờ nhật báo gấp ngang 3D mượt mà",
  },
  "sfx-broadsheet-press": {
    id: "sfx-broadsheet-press",
    label: "Âm thanh chân thực: tách sáp niêm phong, giở trang báo & đóng mộc bưu điện",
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
    label: "Phong bì nhiều lớp kẹp thiệp thật & mở nắp mượt mà hé lộ cặp đôi Chibi",
  },
  "sfx-pastel-chibi": {
    id: "sfx-pastel-chibi",
    label: "Âm thanh chân thực: bẻ dấu sáp tim, rút thiệp & hộp nhạc pastel",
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
    label: "Xé tờ lịch giấy răng cưa mượt mà & đóng dấu mộc đỏ thuần Việt",
  },
  "sfx-swiss-calendar": {
    id: "sfx-swiss-calendar",
    label: "Âm thanh chân thực: xé răng cưa tờ lịch sắc nét & đóng mộc đỏ",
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
    label: "Hai cánh giấy can mờ 3D tách mở lộ tranh phác thảo vẽ nét bút chì",
  },
  "sfx-vellum-sketch": {
    id: "sfx-vellum-sketch",
    label: "Âm thanh chân thực: lướt giấy can, nét bút phác & hộp nhạc ban mai",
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
    label: "Âm thanh chân thực: mở cửa gấm, đàn tranh ngũ cung & hộp sơn mài đỏ",
  },
  "elder-friendly-type": {
    id: "elder-friendly-type",
    label: "Bố cục chữ lớn dễ đọc, tương phản rõ nét & nút bấm rộng thân thiện người lớn tuổi",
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
    label: "Âm thanh chân thực: cửa gỗ nhà thờ, chuông ngân & đàn ống nguyện đường",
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
    label: "Tháo dải ruy băng lụa thiên thanh & cánh hoa huệ trắng trôi nhẹ",
  },
  "sfx-lily-silk": {
    id: "sfx-lily-silk",
    label: "Âm thanh chân thực: tháo nơ lụa, nét cọ màu nước & hợp âm piano thánh ca",
  },
  "watercolor-postcard-story": {
    id: "watercolor-postcard-story",
    label: "Bưu thiếp màu nước lật 3D mượt mà & lịch tháng tự vẽ vòng xanh thiên thanh",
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
    label: "Âm thanh chân thực: trượt đai giấy, bật lửa nến sáp & hợp âm acoustic ấm",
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
    label: "Bìa sách giấy cotton lật mở 3D bản lề trái & nét Thánh Giá ánh sáng",
  },
  "sfx-cotton-minimal": {
    id: "sfx-cotton-minimal",
    label: "Âm thanh chân thực: gáy sách cotton dày, chuông ngân & phong thư dập nổi",
  },
  "swiss-lookbook-story": {
    id: "swiss-lookbook-story",
    label: "Sách ảnh Chuyện Chúng Mình đánh số trang 01 — 04 & lịch vòng cát ấm",
  },
  "cotton-pure-minimal": {
    id: "cotton-pure-minimal",
    label: "Phong cách tối giản khoảng trắng tinh tế & phân tách Thánh lễ – Tiệc",
  },
  "curtain-stage-cover": {
    id: "curtain-stage-cover",
    label: "Bìa rèm lụa ren 2 cánh mở sân khấu lâu đài màu nước Pháp",
  },
  "baroque-gallery-frames": {
    id: "baroque-gallery-frames",
    label: "Phòng tranh 3 khung vàng Baroque lồng ảnh cưới tương tác",
  },
  "watercolor-gift-box": {
    id: "watercolor-gift-box",
    label: "Hộp quà màu nước 2 trạng thái đóng → mở kích hoạt VietQR",
  },
  "s-curve-timeline": {
    id: "s-curve-timeline",
    label: "Đường cong lịch trình tối đa 6 khung giờ trên nền nhung xanh rêu",
  },
  "indochine-envelope-cover": {
    id: "indochine-envelope-cover",
    label: "Bìa phong bì giấy dó mở 3D 2 pha lót đỏ sao vàng & dấu sáp Song Hỷ",
  },
  "stamp-gallery-frames": {
    id: "stamp-gallery-frames",
    label: "Album ảnh cưới lồng khung tem thư răng cưa & dấu mộc bưu điện trái tim",
  },
  "watercolor-procession-band": {
    id: "watercolor-procession-band",
    label: "Dải tranh màu nước đoàn rước dâu Đông Dương ở mục hai gia đình",
  },
  "tropical-song-hy-gift": {
    id: "tropical-song-hy-gift",
    label: "Phong bì mừng cưới Song Hỷ hoa Thiên Điểu đóng → mở kích hoạt VietQR",
  },
  "storybook-cat-cover": {
    id: "storybook-cat-cover",
    label: "Bìa đôi mèo Tam Thể & Ba Tư chuyển cảnh cúi chào đón khách",
  },
  "storybook-gift-box": {
    id: "storybook-gift-box",
    label: "Hộp quà giấy ngà ruy-băng xanh rêu bật nắp tỏa sáng kích hoạt VietQR",
  },
  "hybrid-cat-album": {
    id: "hybrid-cat-album",
    label: "Hỗ trợ tải album ảnh cưới khung giấy ngà & đôi mèo sofa phía trên mã QR",
  },
  "gold-cat-calendar-ring": {
    id: "gold-cat-calendar-ring",
    label: "Vòng khoanh tai mèo vàng đồng rỗng ruột đánh dấu ngày cưới",
  },
  "ginger-aodai-cover": {
    id: "ginger-aodai-cover",
    label: "Bìa chú rể Mèo Cam cầm thiệp chuyển cảnh tung hoa đón khách",
  },
  "lacquer-gift-box": {
    id: "lacquer-gift-box",
    label: "Tráp cưới sơn mài đỏ son bật nắp tỏa cánh sen kích hoạt VietQR",
  },
  "red-cat-calendar-ring": {
    id: "red-cat-calendar-ring",
    label: "Vòng khoanh tai mèo mực đỏ son rỗng ruột đánh dấu ngày cưới",
  },
  "comic-story-timeline": {
    id: "comic-story-timeline",
    label: "3 mốc câu chuyện minh họa dí dỏm & đôi mèo ăn bánh cưới trên mã QR",
  },
  "munchkin-command-cover": {
    id: "munchkin-command-cover",
    label: "Bìa Maine Coon cầm thiệp chuyển cảnh Munchkin chỉ tay mở tiệc",
  },
  "navy-gold-gift-box": {
    id: "navy-gold-gift-box",
    label: "Hộp quà xanh navy nơ vàng bật nắp tỏa sáng kích hoạt VietQR",
  },
  "crown-cat-calendar-ring": {
    id: "crown-cat-calendar-ring",
    label: "Vòng khoanh tai mèo vương miện vàng sâm-panh đánh dấu ngày cưới",
  },
  "height-gap-story": {
    id: "height-gap-story",
    label: "3 mốc câu chuyện minh họa chênh lệch chiều cao & đôi mèo nghỉ trưa trên mã QR",
  },
  "muop-envelope-cover": {
    id: "muop-envelope-cover",
    label: "Bìa phong thư buộc dây cói đóng mở êm ái lộ đôi mèo vẫy chào (không âm thanh mở)",
  },
  "jade-lacquer-gift-box": {
    id: "jade-lacquer-gift-box",
    label: "Hộp quà sơn mài xanh ngọc – kem mở nắp lộ phong bao đỏ kích hoạt VietQR",
  },
  "jade-blossom-calendar-ring": {
    id: "jade-blossom-calendar-ring",
    label: "Vòng cọ mực xanh ngọc điểm hoa giấy rỗng ruột đánh dấu ngày cưới",
  },
  "childhood-story-album": {
    id: "childhood-story-album",
    label: "3 mốc câu chuyện thanh mai trúc mã & 2 tranh kỷ niệm xóm nhỏ dự phòng cho Album",
  },
  "ragdoll-silk-cover": {
    id: "ragdoll-silk-cover",
    label: "Bìa phong thư giấy lụa xanh sương sớm niêm phong dấu sáp bạc (không âm thanh mở)",
  },
  "pearl-silk-gift-box": {
    id: "pearl-silk-gift-box",
    label: "Hộp quà lụa xanh sương sớm – trắng ngà mở nắp lộ phong bao ngọc trai kích hoạt VietQR",
  },
  "silver-lily-calendar-ring": {
    id: "silver-lily-calendar-ring",
    label: "Vòng màu nước xanh sương điểm ngọc trai rỗng ruột đánh dấu ngày cưới",
  },
  "quiet-luxury-cat-album": {
    id: "quiet-luxury-cat-album",
    label: "3 mốc câu chuyện bình yên & 2 tranh piano – ban công dự phòng cho Album",
  },
  "dalat-kraft-cover": {
    id: "dalat-kraft-cover",
    label: "Bìa phong thư kraft kem buộc dây gai cài lá khuynh diệp (không âm thanh mở)",
  },
  "pine-wood-gift-box": {
    id: "pine-wood-gift-box",
    label: "Hộp quà gỗ thông vải bố thắt nơ xanh xô thơm mở nắp kích hoạt VietQR",
  },
  "sage-daisy-calendar-ring": {
    id: "sage-daisy-calendar-ring",
    label: "Vòng lá khuynh diệp & cúc trắng nhí rỗng ruột đánh dấu ngày cưới",
  },
  "dalat-garden-story-album": {
    id: "dalat-garden-story-album",
    label: "3 mốc câu chuyện đồi thông & 2 tranh lửa trại – dã ngoại dự phòng cho Album",
  },
  "amalfi-ceramic-cover": {
    id: "amalfi-ceramic-cover",
    label: "Bìa phong bì gốm xanh cobalt niêm phong dấu sáp chanh vàng (không âm thanh mở)",
  },
  "majolica-gift-box": {
    id: "majolica-gift-box",
    label: "Hộp quà gốm Majolica thắt nơ vàng bơ mở nắp lộ phong bao lụa kích hoạt VietQR",
  },
  "lemon-blossom-calendar-ring": {
    id: "lemon-blossom-calendar-ring",
    label: "Vòng lá chanh & hoa trắng rỗng ruột đánh dấu ngày cưới",
  },
  "amalfi-story-album": {
    id: "amalfi-story-album",
    label: "3 mốc chuyện tình phố biển & 2 tranh chèo thuyền – tiệc tối dự phòng cho Album",
  },
  "giay-do-cover": {
    id: "giay-do-cover",
    label: "Bìa phong bì giấy dó hồi văn lam chàm dấu sáp sen đỏ (không âm thanh mở)",
  },
  "hue-lacquer-gift-box": {
    id: "hue-lacquer-gift-box",
    label: "Tráp sơn mài đỏ son viền vàng tua rua mở nắp lộ phong bao gấm kích hoạt VietQR",
  },
  "lotus-wreath-calendar-ring": {
    id: "lotus-wreath-calendar-ring",
    label: "Vòng lá sen & nụ sen hồng rỗng ruột đánh dấu ngày cưới",
  },
  "imperial-hue-story-album": {
    id: "imperial-hue-story-album",
    label: "3 mốc chuyện tình cố đô & 2 tranh vườn sen – đêm đèn lồng dự phòng cho Album",
  },
  "washi-mizuhiki-cover": {
    id: "washi-mizuhiki-cover",
    label: "Bìa phong bì giấy washi thắt dây mizuhiki & hoa anh đào (không âm thanh mở)",
  },
  "furoshiki-gift-box": {
    id: "furoshiki-gift-box",
    label: "Hộp quà gỗ bọc khăn furoshiki hồng phấn mở nắp lộ phong bì kích hoạt VietQR",
  },
  "sakura-matcha-calendar-ring": {
    id: "sakura-matcha-calendar-ring",
    label: "Vòng cọ matcha & hoa anh đào rỗng ruột đánh dấu ngày cưới",
  },
  "kyoto-tea-story-album": {
    id: "kyoto-tea-story-album",
    label: "3 mốc chuyện tình vườn trà & 2 tranh dạo kênh – đêm đèn lồng dự phòng cho Album",
  },
  "contract-folder-cover": {
    id: "contract-folder-cover",
    label: "Bìa hồ sơ linen kem buộc dây đỏ mở trượt thẻ Đã Phê Duyệt (không âm thanh mở)",
  },
  "studio-binder-hero": {
    id: "studio-binder-hero",
    label: "Ảnh cưới thật kẹp bằng binder clip đen đồng trên nền giấy hồ sơ phẳng studio",
  },
  "rubber-stamp-calendar-ring": {
    id: "rubber-stamp-calendar-ring",
    label: "Vòng vết mực dấu cao su đỏ rỗng ruột đóng dấu ngày cưới trên lịch tháng",
  },
  "evidence-dossier-album": {
    id: "evidence-dossier-album",
    label: "Album ảnh cưới đánh số hồ sơ FIG. 01–08 kèm 3 mốc Hành Trình Thẩm Định Gen Z",
  },
  "dev-pr-merge-cover": {
    id: "dev-pr-merge-cover",
    label: "Bìa Pull Request & nút Run git merge mở thiệp im lặng (không âm thanh mở)",
  },
  "git-log-story-timeline": {
    id: "git-log-story-timeline",
    label: "Dòng thời gian Chuyện Chúng Mình dạng git log --graph kèm ảnh bàn sáng espresso",
  },
  "contrib-heatmap-calendar": {
    id: "contrib-heatmap-calendar",
    label: "Lịch tháng phong cách contribution grid làm nổi ngày cưới bằng vàng champagne",
  },
  "tulip-blush-envelope-cover": {
    id: "tulip-blush-envelope-cover",
    label: "Bìa phong bì hồng phấn gắn dấu sáp kem viền vàng, thẻ nhung đỏ nơ kem & ảnh Polaroid (mở im lặng)",
  },
  "polaroid-tulip-hero": {
    id: "polaroid-tulip-hero",
    label: "Hero 2 ảnh cưới Polaroid xếp lệch góc cạnh bó hoa tulip hồng thắt nơ đỏ & oval ngày kép",
  },
  "crimson-bow-family-arch": {
    id: "crimson-bow-family-arch",
    label: "Vòm dây ruy-băng đỏ 3 nơ cổ điển kèm 2 trái tim vàng lồng giữa 2 cột gia đình",
  },
  "gold-filigree-ceremony-date": {
    id: "gold-filigree-ceremony-date",
    label: "Khối ngày giờ Lễ Thành Hôn kẻ chỉ đỏ thanh lịch & hoa văn vàng champagne",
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
