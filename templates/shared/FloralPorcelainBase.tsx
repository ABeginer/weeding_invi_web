"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Calendar,
  Clock,
  Heart,
  ExternalLink,
} from "lucide-react";
import { m, useReducedMotion, AnimatePresence } from "motion/react";
import { GiftModal } from "@/components/invitation/GiftModal";
import { GuestAlbumQr } from "@/components/invitation/GuestAlbumQr";
import { playOpenCardSound } from "@/lib/sound-effects";
import { cn, formatLunarDateClean, formatWeddingDateParts } from "@/lib/utils";
import { CANONICAL_SECTION_ORDER } from "@/config/template-sections";
import { getVisibleEvents, getNearestUpcomingEvent, getEventDirectionsUrl } from "@/lib/events";
import type { TemplateData, WeddingEvent, WeddingPlan } from "@/lib/wedding-types";
import { TemplatePhotoPlaceholder } from "../shared/TemplatePhotoPlaceholder";
import { TemplateRsvpSection } from "../shared/TemplateRsvpSection";
import { LiveMusicFloatingButton } from "../shared/LiveMusicFloatingButton";
import { TemplateLightboxModal } from "../shared/TemplateOverlays";
import type { WeddingTemplateProps } from "../types";
import { resolveDressColors, resolveTimeline } from "../shared/template-utils";

export interface FloralPorcelainThemeConfig {
  id: string;
  altLabel: string;
  assetDir: string;
  goldRgb: string;
  defaultDress: string[];
  palette: {
    primary: string;
    primaryDark: string;
    primaryMid: string;
    button: string;
    muted: string;
    subtle: string;
    gold: string;
    goldLight: string;
    surfaceSoft: string;
    surface: string;
    dustCore: string;
  };
}

const DEFAULT_FLORAL_THEME: FloralPorcelainThemeConfig = {
  id: "bach-nguyet",
  altLabel: "Bạch Nguyệt",
  assetDir: "/templates/bach-nguyet",
  goldRgb: "200, 169, 110",
  defaultDress: ["#23382B", "#C8A96E", "#FAF7F2"],
  palette: {
    primary: "#23382B",
    primaryDark: "#18281E",
    primaryMid: "#2D4637",
    button: "#2E4738",
    muted: "#4A5D50",
    subtle: "#6A8071",
    gold: "#C8A96E",
    goldLight: "#E8D5B5",
    surfaceSoft: "#F3EFE8",
    surface: "#FAF7F2",
    dustCore: "#FFF4D9",
  },
};

const FloralThemeContext = React.createContext<FloralPorcelainThemeConfig>(DEFAULT_FLORAL_THEME);

function useFloralPalette() {
  const theme = React.useContext(FloralThemeContext);
  return {
    theme,
    DEEP_SAGE: theme.palette.primary,
    DEEP_SAGE_DARK: theme.palette.primaryDark,
    SAGE_BUTTON: theme.palette.button,
    SAGE_MUTED: theme.palette.muted,
    WARM_IVORY: theme.palette.surface,
    IVORY_CARD: "#FFFFFF",
    IVORY_SOFT: theme.palette.surfaceSoft,
    GOLD_CHAMPAGNE: theme.palette.gold,
    GOLD_LIGHT: theme.palette.goldLight,
    GOLD_BORDER: `rgba(${theme.goldRgb}, 0.45)`,
    GOLD_SOFT: `rgba(${theme.goldRgb}, 0.25)`,
    DEFAULT_DRESS: theme.defaultDress,
  };
}

const TITLE_FONT = 'var(--font-playfair), "Playfair Display", Georgia, serif';
const NAME_FONT = 'var(--font-great-vibes), "Great Vibes", cursive';
const BODY_FONT = 'var(--font-be-vietnam), "Be Vietnam Pro", sans-serif';
const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

const DEFAULT_TIMELINE = [
  { time: "17:30", label: "Đón tiếp quan khách & Chụp ảnh lưu niệm" },
  { time: "18:30", label: "Lễ thành hôn & Trao lời hẹn ước" },
  { time: "19:00", label: "Khai tiệc mừng uyên ương hạnh phúc" },
  { time: "20:00", label: "Giai điệu âm nhạc & Trò chơi gắn kết" },
  { time: "21:00", label: "Tiễn khách & Trao quà cảm tạ" },
];

export interface FloralPorcelainBaseProps extends WeddingTemplateProps {
  theme: FloralPorcelainThemeConfig;
}


/* ------------------------------------------------------------
   Hiệu ứng Hạt Bụi Vàng & Cánh Hoa Trôi Nhẹ (Botanical Particles)
   ------------------------------------------------------------ */
function BotanicalDustParticles({ count = 16 }: { count?: number }) {
  const { theme } = useFloralPalette();
  const reduce = useReducedMotion();
  const particles = React.useMemo(() => {
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      left: `${(idx * 19) % 94 + 3}%`,
      size: (idx % 3) + 2,
      duration: 7 + (idx % 4) * 2,
      delay: (idx * 0.5) % 4,
      yOffset: 25 + (idx % 4) * 20,
    }));
  }, [count]);

  if (reduce) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <m.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            bottom: "-10px",
            width: p.size,
            height: p.size,
            background: `radial-gradient(circle, ${theme.palette.dustCore} 20%, ${theme.palette.gold} 70%, transparent 100%)`,
            boxShadow: `0 0 6px 1px rgba(${theme.goldRgb}, 0.6)`,
          }}
          animate={{
            y: [0, -420 - p.yOffset],
            x: [0, (p.id % 2 === 0 ? 1 : -1) * 18, 0],
            opacity: [0, 0.85, 0.95, 0.35, 0],
            scale: [0.6, 1.2, 1, 0.5],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================
   LỚP 1: MÀN HÌNH BÌA MỞ THIỆP (ENVELOPE COVER)
   - Khóa h-full overflow-hidden khi contained / 100dvh trên thật
   - Thẻ kem lụa ở giữa (my-auto) viền chỉ vàng
   - 4 góc hoa mộc lan corner-tl.webp đối xứng bằng CSS
   - Con dấu sáp vàng wax-seal.webp
   ============================================================ */
interface EnvelopeCoverProps {
  data: TemplateData;
  guestName?: string | null;
  contained: boolean;
  onOpen: () => void;
}

function EnvelopeCover({ data, guestName, contained, onOpen }: EnvelopeCoverProps) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const reduce = useReducedMotion();
  const [openingStage, setOpeningStage] = React.useState(false);

  const visibleEvents = getVisibleEvents(data);
  const primaryEvent = getNearestUpcomingEvent(visibleEvents, data.date);
  const dateFormatted = primaryEvent?.startsAt
    ? formatWeddingDateParts(primaryEvent.startsAt)
    : { weekday: "Chủ Nhật", dotDate: "26.10.2025" };

  const lunarText = primaryEvent?.lunarDate
    ? formatLunarDateClean(primaryEvent.lunarDate)
    : "13 tháng 02 năm Đinh Mùi";

  const handleOpenClick = () => {
    if (openingStage) return;
    setOpeningStage(true);
    playOpenCardSound();
    setTimeout(() => {
      onOpen();
    }, 550);
  };

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center overflow-hidden select-none",
        contained ? "h-full min-h-full" : "min-h-screen-dvh min-h-screen",
      )}
      style={{
        background: `radial-gradient(circle at 50% 45%, ${theme.palette.primaryMid} 0%, ${DEEP_SAGE} 60%, ${DEEP_SAGE_DARK} 100%)`,
      }}
    >
      {/* Background Texture Mobile */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay"
        style={{ backgroundImage: `url('${theme.assetDir}/background-mobile.webp')` }}
      />

      <BotanicalDustParticles count={16} />

      {/* Thẻ Kem Lụa Trung Tâm (Warm Ivory Card) */}
      <m.div
        className={cn(
          "relative z-10 my-auto flex w-full max-w-sm flex-col items-center rounded-2xl p-6 text-center shadow-2xl transition-all",
          contained ? "py-5" : "py-8",
        )}
        style={{
          backgroundColor: WARM_IVORY,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.45)",
        }}
        initial={{ opacity: 0, scale: 0.94, y: 15 }}
        animate={
          openingStage
            ? { opacity: 0, scale: 0.92, y: -20 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
      >
        {/* Khung viền chỉ vàng kim đôi & 4 góc hoa văn mộc lan ôm sát */}
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-[var(--fp-gold)]/50">
          <div className="absolute inset-1 rounded-lg border border-[var(--fp-gold)]/25" />

          {/* 4 Góc hoa mộc lan duy nhất từ corner-tl.webp dùng CSS transforms */}
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/corner-tl.webp`}
            alt=""
            className="pointer-events-none absolute left-0 top-0 h-auto w-11 opacity-85 sm:w-13"
            aria-hidden="true"
          />
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/corner-tl.webp`}
            alt=""
            className="pointer-events-none absolute right-0 top-0 h-auto w-11 -scale-x-100 opacity-85 sm:w-13"
            aria-hidden="true"
          />
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/corner-tl.webp`}
            alt=""
            className="pointer-events-none absolute bottom-0 left-0 h-auto w-11 -scale-y-100 opacity-85 sm:w-13"
            aria-hidden="true"
          />
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/corner-tl.webp`}
            alt=""
            className="pointer-events-none absolute bottom-0 right-0 h-auto w-11 -scale-100 opacity-85 sm:w-13"
            aria-hidden="true"
          />
        </div>

        {/* Con dấu sáp vàng hoàng gia (Wax Seal) */}
        <m.div
          className="relative my-1 flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: EASE_EDITORIAL }}
        >
          {/* Quầng sáng thở vàng champagne */}
          <m.div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle, rgba(${theme.goldRgb},0.4) 0%, rgba(${theme.goldRgb},0.06) 65%, transparent 80%)`,
            }}
            animate={
              reduce
                ? {}
                : {
                  scale: [1, 1.15, 1],
                  opacity: [0.6, 0.95, 0.6],
                }
            }
            transition={{
              duration: 3.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/wax-seal.webp`}
            alt={`Con dấu sáp ${theme.altLabel}`}
            className="relative z-10 h-full w-full object-contain drop-shadow-md"
          />
        </m.div>

        {/* Lời trân trọng kính mời / Tiêu đề */}
        <p
          className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--fp-muted)]"
          style={{ fontFamily: BODY_FONT }}
        >
          {data.ui?.invitePrefix || "Trân Trọng Kính Mời"}
        </p>

        {/* Tên khách mời cá nhân hóa (nếu có) */}
        {guestName && guestName.trim().length > 0 ? (
          <div
            className="my-2 rounded-full px-4 py-1"
            style={{
              backgroundColor: IVORY_SOFT,
              border: `1px solid ${GOLD_BORDER}`,
            }}
          >
            <span
              className="text-xs font-semibold tracking-wider text-[var(--fp-primary)]"
              style={{ fontFamily: BODY_FONT }}
            >
              {guestName}
            </span>
          </div>
        ) : (
          <div className="h-2" />
        )}

        {/* Tên Cô Dâu & Chú Rể: Chia 3 dòng trang nhã */}
        <div className="my-3 flex flex-col items-center px-2">
          <span
            className="text-[34px] font-normal leading-[1.25] tracking-normal text-[var(--fp-primary)] sm:text-[40px]"
            style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
          >
            {data.couple?.groomName ?? "Minh Quân"}
          </span>
          <span
            className="my-0.5 text-[20px] font-normal leading-none text-[var(--fp-gold)] sm:text-[24px]"
            style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
          >
            &amp;
          </span>
          <span
            className="text-[34px] font-normal leading-[1.25] tracking-normal text-[var(--fp-primary)] sm:text-[40px]"
            style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
          >
            {data.couple?.brideName ?? "Bạch Nguyệt"}
          </span>
        </div>

        {/* Dải hoa mộc lan phân cách */}
        <div className="my-2 flex w-full justify-center">
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/divider-floral.webp`}
            alt=""
            className="h-auto w-44 object-contain opacity-90 sm:w-52"
            aria-hidden="true"
          />
        </div>

        {/* Ngày cưới & Ngày âm lịch */}
        <div className="my-2 flex flex-col items-center gap-1">
          <p
            className="text-xs font-bold tracking-[0.25em] uppercase text-[var(--fp-primary)] sm:text-sm"
            style={{ fontFamily: TITLE_FONT }}
          >
            {dateFormatted.weekday} · {dateFormatted.dotDate}
          </p>
          <p
            className="text-[11px] tracking-wider text-[var(--fp-subtle)]"
            style={{ fontFamily: BODY_FONT }}
          >
            (Tức ngày {lunarText})
          </p>
        </div>

        {/* Nút Chạm để mở thiệp */}
        <m.button
          onClick={handleOpenClick}
          className="group relative mt-5 flex items-center justify-center overflow-hidden rounded-full px-7 py-2.5 shadow-md transition-all active:scale-95"
          style={{
            backgroundColor: DEEP_SAGE,
            border: `1.5px solid ${GOLD_CHAMPAGNE}`,
          }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          {/* Quét ánh kim nút */}
          <div
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[var(--fp-gold)]/25 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
            aria-hidden="true"
          />
          <span
            className="relative z-10 text-xs font-semibold tracking-[0.25em] uppercase"
            style={{ fontFamily: BODY_FONT, color: WARM_IVORY }}
          >
            Chạm để mở thiệp
          </span>
        </m.button>
      </m.div>
    </div>
  );
}

/* ============================================================
   SECTION 1: HERO SECTION — KHUNG VÒM HOA MỘC LAN
   - arch-frame.webp ôm trọn ảnh đôi aspect-[3/4]
   - Tiêu đề nghệ thuật & Câu thơ mở đầu
   ============================================================ */
function HeroSection({ data, isOpened }: { data: TemplateData; isOpened: boolean }) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const heroPhotoUrl = data.photos?.heroUrl || "/photos/portrait_cr.webp";

  return (
    <section className="relative overflow-hidden bg-[var(--fp-surface)] px-4 pt-12 pb-16 text-center text-[var(--fp-primary)] md:pt-16 md:pb-24">
      {/* Background Decor */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
        style={{ backgroundImage: `url('${theme.assetDir}/background-mobile.webp')` }}
      />

      <div className="relative z-10 mx-auto max-w-lg">
        {/* Lời tựa mở đầu */}
        <m.p
          className="text-[11px] sm:text-xs uppercase tracking-[0.16em] text-[var(--fp-muted)] text-center"
          style={{ fontFamily: BODY_FONT }}
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          {data.ui?.eyebrow || "Thiệp mời tham dự lễ cưới"}
        </m.p>

        {/* Tên cặp đôi thanh lịch */}
        <m.div
          className="my-4 flex flex-col items-center"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          <h1
            className="px-2 text-[38px] font-normal leading-[1.25] tracking-normal text-[var(--fp-primary)] sm:text-[46px] md:text-[52px]"
            style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
          >
            {data.couple?.groomName ?? "Minh Quân"}
          </h1>
          <span
            className="my-0.5 text-[22px] font-normal leading-none text-[var(--fp-gold)] sm:text-[26px]"
            style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
          >
            &amp;
          </span>
          <h1
            className="px-2 text-[38px] font-normal leading-[1.25] tracking-normal text-[var(--fp-primary)] sm:text-[46px] md:text-[52px]"
            style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
          >
            {data.couple?.brideName ?? "Bạch Nguyệt"}
          </h1>
        </m.div>

        {/* Khung Vòm Hoa Mộc Lan (Arch Frame) bọc ảnh đôi */}
        <m.div
          className="relative mx-auto my-6 flex max-w-xs items-center justify-center sm:max-w-sm"
          initial={{ opacity: 0, scale: 0.92 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: 0.25, ease: EASE_EDITORIAL }}
        >
          <div className="relative aspect-[470/615] w-full">
            {/* Ảnh cưới cặp đôi khớp lòng khung vòm */}
            <div className="absolute left-[10.5%] right-[11.5%] top-[2%] bottom-[14%] overflow-hidden rounded-t-[999px] rounded-b-[28%] shadow-lg">
              <img loading="lazy" decoding="async"
                src={heroPhotoUrl}
                alt="Ảnh cưới uyên ương"
                className="h-full w-full object-cover"
              />
            </div>
            {/* Khung vòm nghệ thuật arch-frame.webp xếp lớp mặt trước */}
            <img loading="lazy" decoding="async"
              src={`${theme.assetDir}/arch-frame.webp`}
              alt=""
              className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
              aria-hidden="true"
            />
          </div>
        </m.div>

        {/* Câu trích dẫn tình yêu / Câu thơ mộc lan */}
        <m.div
          className="mx-auto mt-6 max-w-sm px-4"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.35 }}
        >
          <p
            className="text-xs italic leading-relaxed text-[var(--fp-muted)] sm:text-sm"
            style={{ fontFamily: BODY_FONT }}
          >
            &ldquo;Như đóa mộc lan nở giữa độ xuân thì, tình yêu của chúng ta nguyện vẹn tròn năm tháng.&rdquo;
          </p>
        </m.div>
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 2: THÔNG TIN HAI BÊN GIA ĐÌNH & THƯ MỜI
   - Hai họ tách tên phụ huynh theo &
   - Thẻ gia đình cao bằng nhau (items-stretch)
   ============================================================ */
function FamilySection({ data }: { data: TemplateData }) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const couple = data.couple;

  // Hàm tách sạch tên phụ huynh tại & thành 2 dòng
  const formatParents = (parentsStr?: string | null) => {
    if (!parentsStr) return [];
    return parentsStr
      .split("&")
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  };

  const groomParents = formatParents(couple?.groomParents || "Ông Lê Văn Tuấn & Bà Trần Thị Lan");
  const brideParents = formatParents(couple?.brideParents || "Ông Nguyễn Văn Đức & Bà Phạm Thị Mai");

  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] px-4 py-16 text-[var(--fp-primary)] md:py-20">
      <div className="relative z-10 mx-auto max-w-xl text-center">
        {/* Dải hoa mộc lan phân cách */}
        <div className="mb-4 flex justify-center">
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/divider-floral.webp`}
            alt=""
            className="h-auto w-36 object-contain opacity-85 sm:w-44"
            aria-hidden="true"
          />
        </div>

        <h2
          className="text-xl font-bold tracking-widest text-[var(--fp-primary)] uppercase sm:text-2xl"
          style={{ fontFamily: TITLE_FONT }}
        >
          Thông Tin Gia Đình
        </h2>

        {/* Lưới 2 nhà: Nhà Trai & Nhà Gái (Cao bằng nhau) */}
        <div className="mt-8 grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2">
          {/* Nhà Trai */}
          <m.div
            className="flex h-full flex-col justify-between rounded-xl border border-[var(--fp-gold)]/30 bg-[var(--fp-surface)] p-6 text-center shadow-sm"
            initial={{ opacity: 0, x: -15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div>
              <span
                className="text-xs font-semibold tracking-widest uppercase text-[var(--fp-gold)]"
                style={{ fontFamily: TITLE_FONT }}
              >
                Nhà Trai
              </span>
              <div className="my-3 space-y-1">
                {groomParents.map((name, i) => (
                  <p
                    key={i}
                    className="text-sm font-medium text-[var(--fp-primary)]"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {name}
                  </p>
                ))}
              </div>
            </div>
            <div className="mt-4 border-t border-[var(--fp-gold)]/20 pt-4">
              <p
                className="text-xs text-[var(--fp-subtle)]"
                style={{ fontFamily: BODY_FONT }}
              >
                {couple?.groomTitle || "Tân Lang"}
              </p>
              <p
                className="text-[24px] font-normal leading-[1.25] text-[var(--fp-primary)]"
                style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
              >
                {couple?.groomFullName || couple?.groomName || "Lê Minh Quân"}
              </p>
            </div>
          </m.div>

          {/* Nhà Gái */}
          <m.div
            className="flex h-full flex-col justify-between rounded-xl border border-[var(--fp-gold)]/30 bg-[var(--fp-surface)] p-6 text-center shadow-sm"
            initial={{ opacity: 0, x: 15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div>
              <span
                className="text-xs font-semibold tracking-widest uppercase text-[var(--fp-gold)]"
                style={{ fontFamily: TITLE_FONT }}
              >
                Nhà Gái
              </span>
              <div className="my-3 space-y-1">
                {brideParents.map((name, i) => (
                  <p
                    key={i}
                    className="text-sm font-medium text-[var(--fp-primary)]"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {name}
                  </p>
                ))}
              </div>
            </div>
            <div className="mt-4 border-t border-[var(--fp-gold)]/20 pt-4">
              <p
                className="text-xs text-[var(--fp-subtle)]"
                style={{ fontFamily: BODY_FONT }}
              >
                {couple?.brideTitle || "Tân Nương"}
              </p>
              <p
                className="text-[24px] font-normal leading-[1.25] text-[var(--fp-primary)]"
                style={{ fontFamily: NAME_FONT, fontSynthesis: "none" }}
              >
                {couple?.brideFullName || couple?.brideName || "Nguyễn Bạch Nguyệt"}
              </p>
            </div>
          </m.div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 3: SỰ KIỆN CƯỚI & ĐỊA ĐIỂM (EVENTS)
   - Lễ thành hôn / Tiệc cưới
   - Thời gian, địa chỉ, bản đồ chỉ đường
   ============================================================ */
function EventsSection({ data }: { data: TemplateData }) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const visibleEvents = getVisibleEvents(data);

  return (
    <section className="relative overflow-hidden bg-[var(--fp-surface)] px-4 py-16 text-[var(--fp-primary)] md:py-24">
      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <h2
          className="text-xl font-bold tracking-widest text-[var(--fp-primary)] uppercase sm:text-2xl"
          style={{ fontFamily: TITLE_FONT }}
        >
          Sự Kiện Cưới
        </h2>

        <div
          className={cn(
            "mt-8",
            visibleEvents.length > 1
              ? "grid grid-cols-1 md:grid-cols-2 gap-6 text-left"
              : "max-w-xl mx-auto space-y-6 text-center"
          )}
        >
          {visibleEvents.map((evt, idx) => {
            const dateParts = evt.startsAt ? formatWeddingDateParts(evt.startsAt) : null;
            const lunarStr = evt.lunarDate ? formatLunarDateClean(evt.lunarDate) : null;
            const directionsUrl = getEventDirectionsUrl(evt);

            return (
              <m.div
                key={evt.id || idx}
                className="rounded-2xl border border-[var(--fp-gold)]/35 bg-[#FFFFFF] p-6 text-center shadow-sm md:p-8"
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: idx * 0.15 }}
              >
                {/* Góc trang trí mộc lan */}
                <img loading="lazy" decoding="async"
                  src={`${theme.assetDir}/corner-tl.webp`}
                  alt=""
                  className="pointer-events-none absolute top-0 left-0 h-auto w-8 opacity-60"
                  aria-hidden="true"
                />
                <img loading="lazy" decoding="async"
                  src={`${theme.assetDir}/corner-tl.webp`}
                  alt=""
                  className="pointer-events-none absolute top-0 right-0 h-auto w-8 -scale-x-100 opacity-60"
                  aria-hidden="true"
                />

                <span
                  className="inline-block rounded-full bg-[var(--fp-surface)] px-4 py-1 text-xs font-semibold tracking-wider text-[var(--fp-gold)] uppercase"
                  style={{ fontFamily: TITLE_FONT }}
                >
                  {evt.title || (idx === 0 ? "Lễ Cưới" : `Lễ Cưới ${idx + 1}`)}
                </span>

                {dateParts && (
                  <div className="my-4">
                    <p
                      className="text-base font-bold text-[var(--fp-primary)] sm:text-lg"
                      style={{ fontFamily: TITLE_FONT }}
                    >
                      {dateParts.weekday} · {dateParts.dotDate}
                    </p>
                    {lunarStr && (
                      <p
                        className="text-xs text-[var(--fp-subtle)]"
                        style={{ fontFamily: BODY_FONT }}
                      >
                        (Tức ngày {lunarStr})
                      </p>
                    )}
                  </div>
                )}

                {/* Địa điểm */}
                <div className="my-4 space-y-1">
                  <p
                    className="text-base font-semibold text-[var(--fp-primary)]"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    {evt.venueName}
                  </p>
                  <p
                    className="text-xs text-[var(--fp-muted)]"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {evt.venueAddress}
                  </p>
                </div>

                {/* Nút chỉ đường Google Maps */}
                {directionsUrl && (
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--fp-primary)] bg-[var(--fp-primary)] px-5 py-2 text-xs font-medium text-[var(--fp-surface)] transition-colors hover:bg-[var(--fp-primary-dark)]"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    <MapPin className="h-3.5 w-3.5 text-[var(--fp-gold)]" />
                    <span>Xem vị trí trên Google Maps</span>
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>
                )}
              </m.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 4: ALBUM ẢNH CƯỚI (GALLERY + LIGHTBOX)
   - Coverflow mượt mà
   - Lightbox modal qua createPortal
   ============================================================ */
function GallerySection({ data }: { data: TemplateData }) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const photos = data.photos?.gallery || [];
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  if (photos.length === 0) return null;

  const nextPhoto = () => setActiveIndex((prev) => (prev + 1) % photos.length);
  const prevPhoto = () => setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);

  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] px-4 py-16 text-[var(--fp-primary)] md:py-24">
      <div className="relative z-10 mx-auto max-w-xl text-center">
        <div className="mb-4 flex justify-center">
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/divider-floral.webp`}
            alt=""
            className="h-auto w-36 object-contain opacity-85 sm:w-44"
            aria-hidden="true"
          />
        </div>

        <h2
          className="text-xl font-bold tracking-widest text-[var(--fp-primary)] uppercase sm:text-2xl"
          style={{ fontFamily: TITLE_FONT }}
        >
          Album Ảnh Cưới
        </h2>
        <p
          className="mt-1 text-xs text-[var(--fp-subtle)]"
          style={{ fontFamily: BODY_FONT }}
        >
          Khoảnh khắc tình yêu đơm hoa kết trái
        </p>

        {/* Carousel Coverflow */}
        <div className="relative mx-auto mt-8 flex max-w-md items-center justify-center">
          <button
            onClick={prevPhoto}
            aria-label="Ảnh trước"
            className="absolute left-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fp-primary)]/80 text-[var(--fp-surface)] shadow-md transition-colors hover:bg-[var(--fp-primary)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            onClick={() => setLightboxIndex(activeIndex)}
            className="relative aspect-[3/4] w-full max-w-xs cursor-pointer overflow-hidden rounded-xl border-2 border-[var(--fp-gold)]/40 shadow-lg"
          >
            <img loading="lazy" decoding="async"
              src={photos[activeIndex]?.url}
              alt={photos[activeIndex]?.alt || "Ảnh cưới"}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          </div>

          <button
            onClick={nextPhoto}
            aria-label="Ảnh kế tiếp"
            className="absolute right-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fp-primary)]/80 text-[var(--fp-surface)] shadow-md transition-colors hover:bg-[var(--fp-primary)]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Dots chỉ số ảnh */}
        <div className="mt-4 flex justify-center gap-1.5">
          {photos.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={cn(
                "h-2 rounded-full transition-all",
                activeIndex === i ? "w-6 bg-[var(--fp-gold)]" : "w-2 bg-[var(--fp-gold)]/30",
              )}
              aria-label={`Chuyển đến ảnh ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Lightbox Modal qua Portal */}
      {lightboxIndex !== null && (
        <TemplateLightboxModal
          photos={photos}
          activeIndex={lightboxIndex}
          onChangeIndex={(idx) => setLightboxIndex(idx)}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </section>
  );
}

/* ============================================================
   SECTION 5: LỊCH THÁNG NGÀY CƯỚI & ĐẾM NGƯỢC (CALENDAR)
   - Trái tim nhịp đập nhẹ tại ngày cưới
   - Đếm ngược an toàn hydration
   ============================================================ */
function CalendarCountdownSection({ data }: { data: TemplateData }) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const visibleEvents = getVisibleEvents(data);
  const targetEvent = getNearestUpcomingEvent(visibleEvents, data.date);
  const targetDate = React.useMemo(() => {
    return targetEvent?.startsAt ? new Date(targetEvent.startsAt) : new Date("2025-10-26T10:00:00+07:00");
  }, [targetEvent]);

  // Calendar logic
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth(); // 0..11
  const weddingDay = targetDate.getDate();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sunday

  const eventDays = React.useMemo(() => {
    const events = getVisibleEvents(data);
    const y = targetDate.getFullYear();
    const m = targetDate.getMonth();
    const wDay = targetDate.getDate();
    const set = new Set<number>();
    events.forEach((evt) => {
      const dStr = evt.startsAt || data.date;
      if (!dStr) return;
      const d = new Date(dStr);
      if (d.getFullYear() === y && d.getMonth() === m) {
        set.add(d.getDate());
      }
    });
    if (set.size === 0 && wDay) {
      set.add(wDay);
    }
    return set;
  }, [data, targetDate]);

  // Hydration-safe countdown
  const [timeLeft, setTimeLeft] = React.useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    const updateCountdown = () => {
      const now = new Date().getTime();
      const diff = targetDate.getTime() - now;
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return (
    <section className="relative overflow-hidden bg-[var(--fp-surface)] px-4 py-16 text-[var(--fp-primary)] md:py-24">
      <div className="relative z-10 mx-auto max-w-lg text-center">
        <h2
          className="text-xl font-bold tracking-widest text-[var(--fp-primary)] uppercase sm:text-2xl"
          style={{ fontFamily: TITLE_FONT }}
        >
          Lịch Ngày Vui
        </h2>
        <p
          className="mt-1 text-xs text-[var(--fp-subtle)]"
          style={{ fontFamily: BODY_FONT }}
        >
          Tháng {month + 1} Năm {year}
        </p>

        {/* Lưới lịch tháng */}
        <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-[var(--fp-gold)]/30 bg-[#FFFFFF] p-5 shadow-sm">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[var(--fp-muted)]">
            <span>CN</span>
            <span>T2</span>
            <span>T3</span>
            <span>T4</span>
            <span>T5</span>
            <span>T6</span>
            <span>T7</span>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstDayIndex }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8 w-8" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isWeddingDay = eventDays.has(day);
              return (
                <div
                  key={`day-${day}`}
                  className="flex h-8 w-8 items-center justify-center font-medium"
                >
                  {isWeddingDay ? (
                    <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[var(--fp-primary)] text-xs font-bold text-[var(--fp-surface)] shadow-md">
                      <span>{day}</span>
                      <Heart className="absolute -top-1 -right-1 h-3 w-3 fill-[var(--fp-gold)] text-[var(--fp-gold)] animate-pulse" />
                    </div>
                  ) : (
                    <span className="text-[var(--fp-primary)]">{day}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Khối đếm ngược (Countdown) */}
        {isClient && (
          <div className="mt-8 flex justify-center gap-3 text-center sm:gap-4">
            {[
              { val: timeLeft.days, label: "Ngày" },
              { val: timeLeft.hours, label: "Giờ" },
              { val: timeLeft.minutes, label: "Phút" },
              { val: timeLeft.seconds, label: "Giây" },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex w-16 flex-col items-center justify-center rounded-xl border border-[var(--fp-gold)]/30 bg-[#FFFFFF] p-2.5 shadow-sm sm:w-20 sm:p-3"
              >
                <span
                  className="text-xl font-bold text-[var(--fp-primary)] sm:text-2xl"
                  style={{ fontFamily: TITLE_FONT }}
                >
                  {String(item.val).padStart(2, "0")}
                </span>
                <span
                  className="mt-0.5 text-[10px] uppercase tracking-wider text-[var(--fp-subtle)]"
                  style={{ fontFamily: BODY_FONT }}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 6: LỊCH TRÌNH TIỆC CƯỚI & DRESS CODE (TIMELINE)
   ============================================================ */
function TimelineSection({ data }: { data: TemplateData }) {
  const { theme, DEEP_SAGE, DEEP_SAGE_DARK, SAGE_BUTTON, SAGE_MUTED, WARM_IVORY, IVORY_CARD, IVORY_SOFT, GOLD_CHAMPAGNE, GOLD_LIGHT, GOLD_BORDER, GOLD_SOFT, DEFAULT_DRESS } = useFloralPalette();
  const timeline = resolveTimeline(data, DEFAULT_TIMELINE);
  const dressColors = resolveDressColors(data, DEFAULT_DRESS);

  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] px-4 py-16 text-[var(--fp-primary)] md:py-24">
      <div className="relative z-10 mx-auto max-w-lg text-center">
        <h2
          className="text-xl font-bold tracking-widest text-[var(--fp-primary)] uppercase sm:text-2xl"
          style={{ fontFamily: TITLE_FONT }}
        >
          Lịch Trình Hôn Lễ
        </h2>
        <p
          className="mt-1 text-xs text-[var(--fp-subtle)]"
          style={{ fontFamily: BODY_FONT }}
        >
          Các mốc thời gian quan trọng trong ngày vui
        </p>

        {/* Timeline dọc */}
        <div className="relative mx-auto mt-8 max-w-sm pl-6 text-left">
          {/* Đường kẻ nối dọc */}
          <div className="absolute top-3 bottom-3 left-2.5 w-0.5 bg-[var(--fp-gold)]/35" />

          <div className="space-y-6">
            {timeline.map((item, idx) => (
              <div key={idx} className="relative flex items-start gap-4">
                {/* Node hoa mộc lan / chấm tròn */}
                <div className="relative z-10 -ml-5.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--fp-gold)] bg-[var(--fp-surface)]">
                  <div className="h-2 w-2 rounded-full bg-[var(--fp-primary)]" />
                </div>
                <div>
                  <span
                    className="text-xs font-bold text-[var(--fp-gold)]"
                    style={{ fontFamily: TITLE_FONT }}
                  >
                    {item.time}
                  </span>
                  <p
                    className="text-sm font-medium text-[var(--fp-primary)]"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {item.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dress Code Section */}
        {dressColors && dressColors.length > 0 && (
          <div className="mt-12 rounded-2xl border border-[var(--fp-gold)]/30 bg-[var(--fp-surface)] p-6 text-center">
            <h3
              className="text-sm font-bold tracking-widest uppercase text-[var(--fp-primary)]"
              style={{ fontFamily: TITLE_FONT }}
            >
              Trang Phục Gợi Ý
            </h3>
            <div className="mt-5 flex items-center justify-center gap-4 sm:gap-6">
              {dressColors.map((hex, idx) => (
                <div
                  key={idx}
                  className="h-10 w-10 sm:h-12 sm:w-12 rounded-full border-2 border-[#FFFFFF] shadow-md transition-transform hover:scale-110"
                  style={{ backgroundColor: hex }}
                  title={hex}
                  aria-label={`Màu trang phục ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 7: HỘP MỪNG CƯỚI 3 TRẠNG THÁI (GIFT BOX & MODAL)
   - Preload 3 ảnh kích thước & baseline đồng nhất 270x525
   - Layout shift = 0px
   - createPortal mở GiftModal với tone "emerald"
   ============================================================ */
function GiftSection({
  data,
  plan,
  guestName,
}: {
  data: TemplateData;
  plan?: WeddingPlan;
  guestName?: string | null;
}) {
  const { theme } = useFloralPalette();
  const [giftState, setGiftState] = React.useState<"normal" | "hover" | "active">("normal");
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const handleBoxClick = () => {
    setGiftState("active");
    setTimeout(() => {
      setIsModalOpen(true);
      setGiftState("normal");
    }, 450);
  };

  return (
    <section className="relative overflow-hidden bg-[var(--fp-surface)] px-4 py-16 text-[var(--fp-primary)] md:py-24">
      <div className="relative z-10 mx-auto max-w-lg text-center">
        <h2
          className="text-xl font-bold tracking-widest text-[var(--fp-primary)] uppercase sm:text-2xl"
          style={{ fontFamily: TITLE_FONT }}
        >
          Hộp Mừng Cưới
        </h2>
        <p
          className="mt-1 text-xs text-[var(--fp-subtle)]"
          style={{ fontFamily: BODY_FONT }}
        >
          Gửi trọn yêu thương và lời chúc phúc đến cô dâu & chú rể
        </p>

        {/* Hộp quà 3 trạng thái có baseline và kích thước đồng nhất */}
        <div
          onClick={handleBoxClick}
          onMouseEnter={() => setGiftState("hover")}
          onMouseLeave={() => setGiftState("normal")}
          className="group relative mx-auto my-6 flex h-[350px] w-[180px] cursor-pointer items-end justify-center transition-transform hover:scale-105 active:scale-95 sm:h-[400px] sm:w-[206px]"
        >
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/gift-normal.webp`}
            alt="Hộp mừng cưới"
            className={cn(
              "absolute bottom-0 h-full w-full object-contain transition-opacity duration-300",
              giftState === "normal" ? "opacity-100" : "opacity-0",
            )}
          />
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/gift-hover.webp`}
            alt="Hộp mừng cưới mở nắp"
            className={cn(
              "absolute bottom-0 h-full w-full object-contain transition-opacity duration-300",
              giftState === "hover" ? "opacity-100" : "opacity-0",
            )}
          />
          <img loading="lazy" decoding="async"
            src={`${theme.assetDir}/gift-active.webp`}
            alt="Hộp mừng cưới trao lì xì"
            className={cn(
              "absolute bottom-0 h-full w-full object-contain transition-opacity duration-300",
              giftState === "active" ? "opacity-100" : "opacity-0",
            )}
          />
        </div>

        <button
          onClick={handleBoxClick}
          className="mt-2 inline-flex items-center gap-2 rounded-full border border-[var(--fp-gold)] bg-[var(--fp-primary)] px-6 py-2.5 text-xs font-semibold tracking-wider text-[var(--fp-surface)] uppercase shadow-md transition-all hover:bg-[var(--fp-primary-dark)]"
          style={{ fontFamily: BODY_FONT }}
        >
          <span>Gửi Quà Mừng Cưới</span>
        </button>
      </div>

      {/* Modal Mừng Cưới qua Portal */}
      <GiftModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        gift={data.gift}
        plan={plan ?? "free"}
        coupleName={`${data.couple?.groomName ?? "Minh Quân"} & ${data.couple?.brideName ?? "Bạch Nguyệt"}`}
        guestName={guestName}
        tone="olive"
      />
    </section>
  );
}

/* ============================================================
   MAIN COMPONENT: BẠCH NGUYỆT TEMPLATE
   ============================================================ */
export function FloralPorcelainBase({
  theme,
  data,
  mode = "preview",
  contained = false,
  isOpened = false,
  onOpenedChange,
  guestName,
  weddingSlug,
  inviteSlug,
  invitationMode = "public",
}: FloralPorcelainBaseProps) {
  const DEEP_SAGE = theme.palette.primary;
  const SAGE_MUTED = theme.palette.muted;
  const WARM_IVORY = theme.palette.surface;
  const GOLD_CHAMPAGNE = theme.palette.gold;
  const GOLD_LIGHT = theme.palette.goldLight;
  const GOLD_BORDER = `rgba(${theme.goldRgb}, 0.45)`;
  const [openState, setOpenState] = React.useState(isOpened);
  const [coverGone, setCoverGone] = React.useState(isOpened);
  const parentOpenedRef = React.useRef(isOpened);

  // Đồng bộ 2 chiều trạng thái mở bìa
  React.useEffect(() => {
    if (isOpened !== parentOpenedRef.current) {
      parentOpenedRef.current = isOpened;
      setOpenState(isOpened);
      if (isOpened) {
        setCoverGone(true);
      } else {
        setCoverGone(false);
      }
    }
  }, [isOpened]);

  const handleOpenInvitation = () => {
    setOpenState(true);
    setCoverGone(true);
    onOpenedChange?.(true);
    try {
      window.dispatchEvent(new CustomEvent("inviwedd:open-envelope"));
    } catch { }

    if (!contained && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const safeGuestName = guestName || null;
  const hidden = new Set(data.hiddenSections ?? []);
  const order = data.sectionOrder?.length ? data.sectionOrder : CANONICAL_SECTION_ORDER;
  const orderOf = (key: string) => {
    const idx = order.indexOf(key);
    return idx === -1 ? 99 : idx;
  };

  return (
    <FloralThemeContext.Provider value={theme}>
    <div
      className={cn(
        "relative w-full bg-[var(--fp-surface)] text-[var(--fp-primary)] selection:bg-[var(--fp-gold)]/20",
        // Khóa chiều cao chống trôi khi bìa chưa mở (card_exp.md §5)
        !coverGone && (contained ? "h-full overflow-hidden" : "h-screen-dvh max-h-full overflow-hidden"),
      )}
    >
      {/* --------------------------------------------------------
          LỚP 1: MÀN HÌNH BÌA PHONG BÌ MỞ THIỆP
          -------------------------------------------------------- */}
      <AnimatePresence>
        {!coverGone && (
          <m.div
            className="absolute inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <EnvelopeCover
              data={data}
              guestName={safeGuestName}
              contained={contained}
              onOpen={handleOpenInvitation}
            />
          </m.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------
          LỚP 2: NÚT NHẠC NỀN NỔI
          -------------------------------------------------------- */}
      <LiveMusicFloatingButton
        src={data.music?.src}
        title={data.music?.title || "Giai điệu Mộc Lan"}
        visible={openState}
        tone="flowery"
      />

      {/* --------------------------------------------------------
          LỚP 3: RUỘT THIỆP CƯỚI CHÍNH (Ẩn khi chưa mở thiệp)
          -------------------------------------------------------- */}
      <main
        className={cn(
          "relative z-10 transition-opacity duration-700",
          !openState ? "hidden opacity-0 pointer-events-none" : "opacity-100",
        )}
      >
        {/* Section 1: Hero chào mừng & Khung vòm hoa mộc lan */}
        <HeroSection data={data} isOpened={openState} />

        <div className="flex flex-col">
          {/* Section 2: Thông tin gia đình */}
          {!hidden.has("family") && (
            <div style={{ order: orderOf("family") }}>
              <FamilySection data={data} />
            </div>
          )}

          {/* Section 3: Sự kiện cưới & bản đồ chỉ đường */}
          {!hidden.has("map") && (
            <div style={{ order: orderOf("map") }}>
              <EventsSection data={data} />
            </div>
          )}

          {/* Section 5: Lịch trình & Dress code */}
          {!hidden.has("dresscode") && (
            <div style={{ order: orderOf("dresscode") }}>
              <TimelineSection data={data} />
            </div>
          )}

          {/* Section 6: Lịch ngày vui & đếm ngược */}
          {!hidden.has("calendar") && (
            <div style={{ order: orderOf("calendar") }}>
              <CalendarCountdownSection data={data} />
            </div>
          )}

          {/* Section 7: Hộp mừng cưới 3 trạng thái & VietQR */}
          {!hidden.has("gift") && (
            <div style={{ order: orderOf("gift") }}>
              <GiftSection data={data} plan={data.plan} guestName={safeGuestName} />
            </div>
          )}

          {/* Section 8: Form xác nhận tham dự RSVP & Sổ lưu bút (Không bọc viền trắng) */}
          {!hidden.has("rsvp") && (
            <div style={{ order: orderOf("rsvp") }}>
              <section className="relative overflow-hidden bg-[var(--fp-primary-dark)] px-4 py-16 text-[var(--fp-surface)] md:py-24">
                <div
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
                  style={{ backgroundImage: `url('${theme.assetDir}/background-mobile.webp')` }}
                />
                <BotanicalDustParticles count={16} />

                <div className="relative z-10 mx-auto max-w-xl">
                  <TemplateRsvpSection
                    data={data}
                    mode={mode}
                    tone="obsidian"
                    contained={contained}
                    inviteSlug={inviteSlug}
                    weddingSlug={weddingSlug}
                    invitationMode={invitationMode}
                    guestName={guestName}
                  />
                </div>
              </section>
            </div>
          )}

          {/* Section 9: Album ảnh cưới coverflow */}
          {!hidden.has("album") && (
            <div style={{ order: orderOf("album") }}>
              <GallerySection data={data} />
            </div>
          )}

          {/* Section 10: QR Album chia sẻ ảnh tiệc cưới cho gói trả phí */}
          {data.plan !== "free" && !hidden.has("albumQr") && weddingSlug && (
            <div style={{ order: orderOf("albumQr") }}>
              <section className="relative overflow-hidden bg-[var(--fp-primary-dark)] px-4 py-12 text-[var(--fp-surface)] md:py-16">
                <div className="relative z-10 mx-auto flex max-w-xl justify-center">
                  <GuestAlbumQr
                    slug={weddingSlug}
                    accentColor={theme.palette.primary}
                    textColor={theme.palette.surface}
                    mutedColor={theme.palette.gold}
                  />
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer chúc phúc chân trang */}
        <footer className="border-t border-[var(--fp-gold)]/20 bg-[var(--fp-primary-dark)] px-4 py-12 text-center text-xs text-[var(--fp-surface)]/60">
          <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
            <Heart className="h-4 w-4 text-[var(--fp-gold)]" />
            <p className="tracking-widest uppercase text-[var(--fp-surface)]">
              {data.couple?.groomName ?? "Chú Rể"} &amp; {data.couple?.brideName ?? "Cô Dâu"}
            </p>
            <p className="text-[11px] text-[var(--fp-surface)]/50">
              Cảm ơn quý khách đã gửi trọn yêu thương cùng chúng tôi
            </p>
          </div>
        </footer>
      </main>
    </div>
    </FloralThemeContext.Provider>
  );
}

