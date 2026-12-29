import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { BuriedInviteChat } from "../components/BuriedInviteChat";
import { ConfusedGuestCard } from "../components/ConfusedGuestCard";
import { HighlightBox } from "../components/HighlightBox";
import {
  REELS_SAFE_ZONE,
  SafeZoneOverlay,
  type SafeZoneRect,
} from "../components/SafeZoneOverlay";
import { FONT_SANS, FONT_SERIF } from "../fonts";

export type SubtitlePhrase = {
  start: number;
  end: number;
  text: string;
};

export type SpeechSegment = {
  start: number;
  end: number;
};

export type HighlightBoxConfig = {
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  label?: string;
  labelAlign?: "left" | "right" | "center" | "inline-right";
  labelPosition?: { x: number; y: number };
  accentColor?: string;
};

export type FloatingToastConfig = {
  text: string;
  startFrame: number;
  endFrame: number;
  bottomPx: number;
  /** Che thanh đáy web / toast gốc bên dưới vùng Meta Reels để tránh hiện 2 toast trùng nhau */
  maskBottomHeightPx?: number;
};

export type CameraTransformConfig = {
  startScale: number;
  midScale: number;
  endScale: number;
  startY: number;
  midY: number;
  endY: number;
  originYPercent?: number;
};

export type PainPointStoryViralProps = {
  project: string;
  hookEyebrow: string;
  hookText: string;
  /** Tách lớp nền bằng blur nhẹ + overlay mờ tối ấm 20-30% ở Hook sharp-frame0 */
  hookBackdropBlur?: boolean;
  /** Dòng phụ cung cấp ngữ cảnh tắt tiếng ngay dưới/trên pill Hook (vd: "Trên 150 thiệp đã gửi qua Zalo") */
  hookSubLabel?: string;
  /** Số cần hiệu ứng scale nảy nhẹ ở frame 0-12 trong hookText (vd: "38") */
  hookBounceNumber?: string;
  /** Vị trí top (px) của thẻ chữ Hook ở chế độ sharp-frame0; mặc định safeZone.top + 56 */
  hookCardTopPx?: number;
  /** Số frame fade-out dứt điểm pill Hook trước điểm chuyển cảnh (tránh đè text sang cảnh sau) */
  hookExitFadeFrames?: number;
  /** Vị trí top cố định của nhãn "Số liệu minh họa" (đảm bảo tách khỏi pill Hook >= 24px) */
  disclaimerTopPx?: number;
  /** Kiểu chuyển cảnh: "fade" (mặc định cho chot-mam-tiec) hoặc "fade-through-cream" (0 ghosting) */
  transitionMode?: "fade" | "fade-through-cream";
  /** Toast nổi đồng bộ InviWedd nằm trong Safe Zone ở cảnh Copy & Zalo (tránh vùng chết Meta bottom >= 420px) */
  floatingToast?: FloatingToastConfig;
  /** Mức volume BGM khi có voiceover (mặc định 0.14) */
  bgmDuckVolume?: number;
  /** Mức volume BGM khi hết voiceover / outro (mặc định 0.55) */
  bgmIdleVolume?: number;
  /** Phần chữ nhấn mạnh ở Hook (chế độ sharp-frame0) hoặc để trống */
  hookHighlight?: string;
  hookStyle?: "counter-blur" | "sharp-frame0";
  painAmountTarget: number;
  painAmountSuffix: string;
  ctaTitle: string;
  ctaSubtitle: string;
  /** Ghi chú hạn mức gói Free trên thẻ kết (ví dụ "Miễn phí đến 20 khách") */
  ctaNote?: string;
  domain: string;
  voFile: string;
  bgmFile: string;
  bgmStartSec?: number;
  hookBgClip: string;
  rsvpClip: string;
  dashboardClip: string;
  hookDurationFrames: number;
  /** Khi > 0 sẽ chèn cảnh minh họa giữa Hook và cảnh thao tác 1 */
  chatSceneDurationFrames?: number;
  /** Loại cảnh minh họa nỗi đau (mặc định "buried-chat" cho theo-doi-mo-thiep) */
  interludeVariant?: "buried-chat" | "confused-guest";
  rsvpDurationFrames: number;
  dashboardDurationFrames: number;
  ctaDurationFrames: number;
  transitionFrames: number;
  safeZone?: SafeZoneRect;
  /** Vị trí bottom (px) của hộp phụ đề; mặc định bám safeZone.bottom + 24. Truyền 360 để khớp MarginV=360 của inviwedd-auto-reels */
  subtitleBottomPx?: number;
  hideSubtitlesBeforeFrame?: number;
  illustrationDisclaimer?: string;
  scene1Transform?: CameraTransformConfig;
  scene1Highlight?: HighlightBoxConfig;
  scene2Transform?: CameraTransformConfig;
  scene2Highlight?: HighlightBoxConfig;
  phrases: SubtitlePhrase[];
  speechSegments: SpeechSegment[];
  debugSafeZone?: boolean;
};

export const DEFAULT_PAIN_POINT_PROPS: PainPointStoryViralProps = {
  project: "chot-mam-tiec",
  hookEyebrow: "CHỐT MÂM TIỆC CƯỚI",
  hookText: "Đặt dư 3 mâm tiệc cưới là bay gọn",
  hookStyle: "counter-blur",
  painAmountTarget: 15000000,
  painAmountSuffix: "đ",
  ctaTitle: "Chốt mâm chuẩn từng ghế",
  ctaSubtitle: "Tạo thử miễn phí tại",
  domain: "inviwedd.date",
  voFile: "chot-mam-tiec.mp3",
  bgmFile: "nhat-ky-mua-yeu-acoustic.mp3",
  bgmStartSec: 18,
  hookBgClip: "01-hook-bg.mp4",
  rsvpClip: "02-rsvp-tap.mp4",
  dashboardClip: "03-dashboard-stats.mp4",
  hookDurationFrames: 84, // ~2.8s (net ~2.5s after 10f transition)
  chatSceneDurationFrames: 0,
  rsvpDurationFrames: 180, // 6.0s
  dashboardDurationFrames: 276, // 9.2s
  ctaDurationFrames: 68, // ~2.27s
  transitionFrames: 10,
  phrases: [],
  speechSegments: [],
  debugSafeZone: false,
};

export function computePainPointTotalFrames(
  props: PainPointStoryViralProps,
): number {
  const hasChat = (props.chatSceneDurationFrames ?? 0) > 0;
  const isSequential = props.transitionMode === "fade-through-cream";
  const numTransitions = isSequential ? 0 : hasChat ? 4 : 3;
  return (
    props.hookDurationFrames +
    (hasChat ? props.chatSceneDurationFrames ?? 0 : 0) +
    props.rsvpDurationFrames +
    props.dashboardDurationFrames +
    props.ctaDurationFrames -
    numTransitions * props.transitionFrames
  );
}

function formatVnd(amount: number): string {
  return Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const DisclaimerBadge: React.FC<{
  text?: string;
  safeZone: SafeZoneRect;
}> = ({ text, safeZone }) => {
  if (!text) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: safeZone.top + 8,
        right: safeZone.right + 8,
        padding: "5px 12px",
        borderRadius: 999,
        backgroundColor: "rgba(38, 28, 22, 0.72)",
        border: "1px solid rgba(250, 247, 242, 0.28)",
        fontFamily: FONT_SANS,
        fontSize: 18,
        fontWeight: 600,
        color: "#FAF7F2",
        letterSpacing: "0.02em",
        pointerEvents: "none",
        zIndex: 45,
      }}
    >
      {text}
    </div>
  );
};

const SharpFrame0HookScene: React.FC<{
  project: string;
  hookBgClip: string;
  hookText: string;
  hookSubLabel?: string;
  hookBounceNumber?: string;
  hookCardTopPx?: number;
  hookBackdropBlur?: boolean;
  hookExitFadeFrames?: number;
  disclaimerTopPx?: number;
  safeZone: SafeZoneRect;
  illustrationDisclaimer?: string;
}> = ({
  project,
  hookBgClip,
  hookText,
  hookSubLabel,
  hookBounceNumber,
  hookCardTopPx,
  hookBackdropBlur,
  hookExitFadeFrames = 0,
  disclaimerTopPx,
  safeZone,
  illustrationDisclaimer,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const bgScale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.05], {
    extrapolateRight: "clamp",
  });
  const cardTop = hookCardTopPx ?? safeZone.top + 56;

  // Fade-out dứt điểm pill Hook sớm 6-8 frames trước điểm chuyển cảnh để không còn text đè sang cảnh chat
  const textExitOpacity =
    hookExitFadeFrames > 0
      ? interpolate(
          frame,
          [
            Math.max(0, durationInFrames - hookExitFadeFrames - 4),
            Math.max(1, durationInFrames - Math.min(4, hookExitFadeFrames)),
          ],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )
      : 1;

  // Scale nảy nhẹ vào con số nỗi đau ngay frame 0-12
  const numSpring = spring({
    frame,
    fps,
    config: { damping: 11, stiffness: 210, mass: 0.7 },
  });
  const numScale = hookBounceNumber
    ? interpolate(numSpring, [0, 0.65, 1], [1.0, 1.18, 1.0])
    : 1;

  const renderHookText = () => {
    if (!hookBounceNumber || !hookText.includes(hookBounceNumber)) {
      return hookText;
    }
    const idx = hookText.indexOf(hookBounceNumber);
    const before = hookText.slice(0, idx);
    const after = hookText.slice(idx + hookBounceNumber.length);
    return (
      <>
        {before}
        <span
          style={{
            display: "inline-block",
            color: "#FF9F8E",
            transform: `scale(${numScale})`,
            transformOrigin: "center bottom",
            marginRight: 2,
          }}
        >
          {hookBounceNumber}
        </span>
        {after}
      </>
    );
  };

  // Tách hoàn toàn nhãn "Số liệu minh họa" khỏi pill Hook (khoảng cách >= 24px)
  const resolvedDisclaimerTop =
    disclaimerTopPx ?? (hookBackdropBlur ? Math.max(safeZone.top, cardTop - 68) : safeZone.top + 8);

  return (
    <AbsoluteFill style={{ backgroundColor: "#FAF8F5", overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(`clips/${project}/${hookBgClip}`)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: hookBackdropBlur ? "blur(3.5px) brightness(0.94)" : undefined,
          transform: `scale(${bgScale})`,
          transformOrigin: "50% 42%",
        }}
      />

      {hookBackdropBlur ? (
        <AbsoluteFill
          style={{
            backgroundColor: "rgba(32, 22, 16, 0.24)",
            backdropFilter: "blur(2px)",
            WebkitBackdropFilter: "blur(2px)",
            pointerEvents: "none",
          }}
        />
      ) : null}

      {illustrationDisclaimer ? (
        <div
          style={{
            position: "absolute",
            top: resolvedDisclaimerTop,
            right: safeZone.right + 8,
            padding: "6px 15px",
            borderRadius: 999,
            backgroundColor: "rgba(38, 28, 22, 0.84)",
            border: "1.5px solid rgba(250, 247, 242, 0.34)",
            fontFamily: FONT_SANS,
            fontSize: 18,
            fontWeight: 600,
            color: "#FAF7F2",
            letterSpacing: "0.02em",
            pointerEvents: "none",
            opacity: textExitOpacity,
            zIndex: 45,
          }}
        >
          {illustrationDisclaimer}
        </div>
      ) : null}

      {/* Thẻ chữ Hook tương phản cao tách rõ khỏi UI nền + sub-label ngữ cảnh cho người xem tắt tiếng */}
      <div
        style={{
          position: "absolute",
          top: cardTop,
          left: safeZone.left + 8,
          width: safeZone.width - 16,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          opacity: textExitOpacity,
          zIndex: 20,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(38, 25, 20, 0.94)",
            border: "2.5px solid rgba(250, 247, 242, 0.32)",
            borderRadius: 28,
            padding: "24px 30px",
            boxShadow: "0 20px 48px rgba(24, 15, 11, 0.42)",
            textAlign: "center",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <h1
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 50,
              fontWeight: 800,
              lineHeight: 1.22,
              color: "#FAF7F2",
              letterSpacing: "-0.015em",
              textWrap: "balance",
            }}
          >
            {renderHookText()}
          </h1>
        </div>

        {hookSubLabel ? (
          <div
            style={{
              padding: "9px 22px",
              borderRadius: 999,
              backgroundColor: "rgba(139, 30, 36, 0.94)",
              border: "1.5px solid rgba(250, 247, 242, 0.38)",
              boxShadow: "0 10px 24px rgba(24, 15, 11, 0.30)",
              fontFamily: FONT_SANS,
              fontSize: 25,
              fontWeight: 700,
              color: "#FAF7F2",
              letterSpacing: "0.01em",
            }}
          >
            {hookSubLabel}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const VisualHookScene: React.FC<{
  project: string;
  hookBgClip: string;
  hookEyebrow: string;
  hookText: string;
  painAmountTarget: number;
  painAmountSuffix: string;
  safeZone: SafeZoneRect;
}> = ({
  project,
  hookBgClip,
  hookEyebrow,
  hookText,
  painAmountTarget,
  painAmountSuffix,
  safeZone,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 150, mass: 0.85 },
  });
  const countProgress = interpolate(frame, [4, 42], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const currentAmount = painAmountTarget * countProgress;
  const bgScale = interpolate(frame, [0, 84], [1.05, 1.14], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#1D1512", overflow: "hidden" }}>
      {/* Real UI video backdrop with subtle blur (cấm nền trắng chữ trơn) */}
      <OffthreadVideo
        src={staticFile(`clips/${project}/${hookBgClip}`)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: "blur(10px) brightness(0.62)",
          transform: `scale(${bgScale})`,
        }}
      />

      {/* Warm dark editorial overlay for deep contrast */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(36, 22, 16, 0.72) 0%, rgba(28, 18, 14, 0.78) 55%, rgba(22, 14, 11, 0.88) 100%)",
        }}
      />

      {/* Hook content strictly inside Safe Zone */}
      <div
        style={{
          position: "absolute",
          top: safeZone.top,
          left: safeZone.left,
          width: safeZone.width,
          height: safeZone.height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 24px",
          boxSizing: "border-box",
          transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`,
          opacity: interpolate(frame, [0, 8], [0, 1], {
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div
          style={{
            padding: "10px 24px",
            borderRadius: 999,
            backgroundColor: "rgba(232, 93, 74, 0.22)",
            border: "1.5px solid rgba(244, 162, 146, 0.52)",
            fontFamily: FONT_SANS,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: "#FFD8CE",
            marginBottom: 28,
          }}
        >
          {hookEyebrow}
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 54,
            fontWeight: 700,
            lineHeight: 1.28,
            color: "#FAF7F2",
            textShadow: "0 6px 24px rgba(0, 0, 0, 0.45)",
          }}
        >
          {hookText}
        </h1>

        <div
          style={{
            marginTop: 34,
            padding: "20px 36px",
            borderRadius: 26,
            backgroundColor: "rgba(62, 39, 30, 0.88)",
            border: "2px solid rgba(244, 162, 146, 0.65)",
            boxShadow: "0 18px 44px rgba(0, 0, 0, 0.40)",
          }}
        >
          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 82,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "#FF8B7B",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatVnd(currentAmount)}
            {painAmountSuffix}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const RsvpDemoScene: React.FC<{
  project: string;
  rsvpClip: string;
  safeZone: SafeZoneRect;
  transform?: CameraTransformConfig;
  highlight?: HighlightBoxConfig;
  illustrationDisclaimer?: string;
}> = ({ project, rsvpClip, safeZone, transform, highlight, illustrationDisclaimer }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const scale = transform
    ? interpolate(
        frame,
        [0, Math.round(durationInFrames * 0.45), durationInFrames],
        [transform.startScale, transform.midScale, transform.endScale],
        {
          easing: Easing.inOut(Easing.sin),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        },
      )
    : interpolate(frame, [0, durationInFrames], [1.0, 1.14], {
        easing: Easing.inOut(Easing.sin),
        extrapolateRight: "clamp",
      });

  const translateY = transform
    ? interpolate(
        frame,
        [0, Math.round(durationInFrames * 0.45), durationInFrames],
        [transform.startY, transform.midY, transform.endY],
        {
          easing: Easing.inOut(Easing.sin),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        },
      )
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#F6EFE2", overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(`clips/${project}/${rsvpClip}`)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: transform
            ? `translateY(${translateY}px) scale(${scale})`
            : `scale(${scale})`,
          transformOrigin: `50% ${transform?.originYPercent ?? 45}%`,
        }}
      />

      {highlight ? (
        <HighlightBox
          x={highlight.x}
          y={highlight.y}
          width={highlight.width}
          height={highlight.height}
          startFrame={highlight.startFrame}
          endFrame={highlight.endFrame}
          label={highlight.label}
          labelAlign={highlight.labelAlign}
          labelPosition={highlight.labelPosition}
          accentColor={highlight.accentColor ?? "#C94A38"}
        />
      ) : null}

      <DisclaimerBadge text={illustrationDisclaimer} safeZone={safeZone} />
    </AbsoluteFill>
  );
};

const FloatingToastOverlay: React.FC<{
  config: FloatingToastConfig;
  safeZone: SafeZoneRect;
}> = ({ config, safeZone }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < config.startFrame || frame > config.endFrame) {
    return null;
  }
  const localFrame = frame - config.startFrame;
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 190, mass: 0.75 },
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(config.startFrame, config.endFrame - 8), config.endFrame],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const opacity = Math.min(interpolate(enter, [0, 1], [0, 1]), fadeOut);

  return (
    <div
      style={{
        position: "absolute",
        bottom: config.bottomPx,
        left: safeZone.left,
        width: safeZone.width,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 48,
        opacity,
        transform: `translateY(${interpolate(enter, [0, 1], [18, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          backgroundColor: "#ECF5F0",
          border: "2.5px solid #2F6F4E",
          borderRadius: 20,
          padding: "16px 24px",
          maxWidth: safeZone.width - 16,
          boxShadow: "0 14px 36px rgba(24, 52, 36, 0.24)",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 999,
            backgroundColor: "#2F6F4E",
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 21,
            fontWeight: 800,
            flexShrink: 0,
          }}
        >
          ✓
        </div>
        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 25,
            fontWeight: 700,
            color: "#1B4631",
            lineHeight: 1.25,
          }}
        >
          {config.text}
        </span>
      </div>
    </div>
  );
};

const DashboardZoomScene: React.FC<{
  project: string;
  dashboardClip: string;
  safeZone: SafeZoneRect;
  transform?: CameraTransformConfig;
  highlight?: HighlightBoxConfig;
  floatingToast?: FloatingToastConfig;
  illustrationDisclaimer?: string;
}> = ({
  project,
  dashboardClip,
  safeZone,
  transform,
  highlight,
  floatingToast,
  illustrationDisclaimer,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const cam = transform ?? {
    startScale: 1.04,
    midScale: 1.3,
    endScale: 1.28,
    startY: -220,
    midY: -470,
    endY: -450,
    originYPercent: 62,
  };

  // Zoom cận sắc nét trên clip --hi-res 1620×2880
  const scale = interpolate(
    frame,
    [0, Math.round(durationInFrames * 0.45), durationInFrames],
    [cam.startScale, cam.midScale, cam.endScale],
    {
      easing: Easing.inOut(Easing.sin),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  const translateY = interpolate(
    frame,
    [0, Math.round(durationInFrames * 0.4), durationInFrames],
    [cam.startY, cam.midY, cam.endY],
    {
      easing: Easing.inOut(Easing.sin),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const box: HighlightBoxConfig = highlight ?? {
    x: 90,
    y: 490,
    width: 800,
    height: 530,
    startFrame: 36,
    endFrame: Math.max(90, durationInFrames - 24),
    label: "Tự động đếm khách & mặn / chay",
    accentColor: "#C94A38",
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#FAF7F2", overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(`clips/${project}/${dashboardClip}`)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `translateY(${translateY}px) scale(${scale})`,
          transformOrigin: `50% ${cam.originYPercent ?? 62}%`,
        }}
      />

      {/* Che gọn toast gốc nằm sát đáy (vùng chết Meta) để không bị hiện 2 toast trùng nhau */}
      {floatingToast?.maskBottomHeightPx ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: floatingToast.maskBottomHeightPx,
            background:
              "linear-gradient(180deg, rgba(250, 247, 242, 0) 0%, rgba(250, 247, 242, 0.96) 24%, #FAF7F2 42%, #FAF7F2 100%)",
            pointerEvents: "none",
            zIndex: 35,
          }}
        />
      ) : null}

      <HighlightBox
        x={box.x}
        y={box.y}
        width={box.width}
        height={box.height}
        startFrame={box.startFrame}
        endFrame={box.endFrame}
        label={box.label}
        labelAlign={box.labelAlign}
        labelPosition={box.labelPosition}
        accentColor={box.accentColor ?? "#C94A38"}
      />

      {floatingToast ? (
        <FloatingToastOverlay config={floatingToast} safeZone={safeZone} />
      ) : null}

      <DisclaimerBadge text={illustrationDisclaimer} safeZone={safeZone} />
    </AbsoluteFill>
  );
};

const PainPointCtaScene: React.FC<{
  ctaTitle: string;
  ctaSubtitle: string;
  ctaNote?: string;
  domain: string;
  safeZone: SafeZoneRect;
}> = ({ ctaTitle, ctaSubtitle, ctaNote, domain, safeZone }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140, mass: 0.9 },
  });

  // Hiệu ứng nhấn nhẹ (scale pulse + dải sáng lướt qua nút inviwedd.date)
  const pillPulse = 1 + 0.035 * Math.max(0, Math.sin(((frame - 12) / fps) * Math.PI * 2.2));
  const sheenX = interpolate(frame, [16, 46], [-120, 220], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glowStrength = 0.28 + 0.18 * Math.max(0, Math.sin(((frame - 12) / fps) * Math.PI * 2.2));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FAF7F2",
        backgroundImage:
          "radial-gradient(circle at 22% 24%, rgba(196, 154, 108, 0.16), transparent 46%), radial-gradient(circle at 78% 76%, rgba(139, 30, 36, 0.12), transparent 50%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: safeZone.top,
          left: safeZone.left,
          width: safeZone.width,
          height: safeZone.height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 24px",
          boxSizing: "border-box",
          transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateRight: "clamp",
          }),
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: FONT_SERIF,
            fontSize: 66,
            fontWeight: 700,
            lineHeight: 1.2,
            color: "#8B1E24",
          }}
        >
          {ctaTitle}
        </h2>

        <p
          style={{
            margin: "26px 0 20px 0",
            fontFamily: FONT_SANS,
            fontSize: 32,
            fontWeight: 500,
            color: "#5C4B42",
          }}
        >
          {ctaSubtitle}
        </p>

        <div
          style={{
            position: "relative",
            overflow: "hidden",
            padding: "18px 42px",
            borderRadius: 999,
            backgroundColor: "#8B1E24",
            color: "#FAF7F2",
            fontFamily: FONT_SANS,
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: "0.02em",
            boxShadow: `0 14px 36px rgba(139, 30, 36, ${glowStrength.toFixed(2)}), 0 0 0 4px rgba(196, 154, 108, 0.28)`,
            transform: `scale(${frame >= 12 ? pillPulse : 1})`,
          }}
        >
          <span style={{ position: "relative", zIndex: 2 }}>{domain}</span>
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${sheenX}%`,
              width: "45%",
              background:
                "linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.28) 50%, rgba(255,255,255,0) 100%)",
              transform: "skewX(-18deg)",
              pointerEvents: "none",
              zIndex: 1,
            }}
          />
        </div>

        {ctaNote ? (
          <div
            style={{
              marginTop: 22,
              padding: "8px 22px",
              borderRadius: 999,
              backgroundColor: "rgba(139, 30, 36, 0.08)",
              border: "1.5px solid rgba(139, 30, 36, 0.22)",
              fontFamily: FONT_SANS,
              fontSize: 26,
              fontWeight: 700,
              color: "#6B1B20",
            }}
          >
            {ctaNote}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const WhisperSubtitlesOverlay: React.FC<{
  phrases: SubtitlePhrase[];
  hideDuringHookFrames: number;
  hideAfterFrame: number;
  safeZone: SafeZoneRect;
  subtitleBottomPx?: number;
}> = ({ phrases, hideDuringHookFrames, hideAfterFrame, safeZone, subtitleBottomPx }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < hideDuringHookFrames || frame >= hideAfterFrame) {
    return null;
  }

  const sec = frame / fps;
  const active = phrases.find((p) => sec >= p.start - 0.04 && sec <= p.end + 0.06);
  if (!active) return null;

  const localFrame = Math.max(0, Math.round((sec - active.start) * fps));
  const pop = interpolate(localFrame, [0, 5], [0.94, 1], {
    extrapolateRight: "clamp",
  });
  const op = interpolate(localFrame, [0, 4], [0, 1], {
    extrapolateRight: "clamp",
  });

  // Đặt phụ đề ở đáy màn hình (mặc định safeZone.bottom + 24; với theo-doi-mo-thiep truyền 360 khớp MarginV=360 của skill)
  const resolvedBottom = subtitleBottomPx ?? safeZone.bottom + 24;
  return (
    <div
      style={{
        position: "absolute",
        bottom: resolvedBottom,
        left: safeZone.left,
        width: safeZone.width,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 50,
        opacity: op,
        transform: `scale(${pop})`,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(42, 28, 22, 0.88)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          border: "1.5px solid rgba(250, 247, 242, 0.22)",
          borderRadius: 20,
          padding: "14px 26px",
          maxWidth: safeZone.width - 40,
          textAlign: "center",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.34)",
        }}
      >
        <span
          style={{
            fontFamily: FONT_SANS,
            fontSize: 38,
            fontWeight: 700,
            lineHeight: 1.28,
            color: "#FAF7F2",
            textShadow: "0 2px 8px rgba(0, 0, 0, 0.35)",
          }}
        >
          {active.text}
        </span>
      </div>
    </div>
  );
};

const SceneCreamGate: React.FC<{
  durationInFrames: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  children: React.ReactNode;
}> = ({ durationInFrames, fadeInFrames = 3, fadeOutFrames = 3, children }) => {
  const frame = useCurrentFrame();
  const opIn =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const opOut =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [Math.max(0, durationInFrames - fadeOutFrames), durationInFrames - 1],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )
      : 1;
  const scIn =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames + 3], [0.988, 1], {
          easing: Easing.out(Easing.quad),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(opIn, opOut),
        transform: `scale(${scIn})`,
        transformOrigin: "center center",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const PainPointStoryViral: React.FC<PainPointStoryViralProps> = (
  props,
) => {
  const { durationInFrames, fps } = useVideoConfig();
  const safeZone = props.safeZone ?? REELS_SAFE_ZONE;
  const hookStyle = props.hookStyle ?? "counter-blur";
  const chatFrames = props.chatSceneDurationFrames ?? 0;
  const isSequential = props.transitionMode === "fade-through-cream";
  const fadeOutFrames = Math.round(1.4 * fps);
  const transitionTiming = linearTiming({
    durationInFrames: props.transitionFrames,
  });
  const ctaStartFrame = Math.max(0, durationInFrames - props.ctaDurationFrames);
  const hideSubtitlesBefore =
    props.hideSubtitlesBeforeFrame ?? Math.round(2.4 * fps);

  // Tính volume nhạc nền mượt với ramp 0.3s (Audio Ducking theo speechSegments)
  const duckVol = props.bgmDuckVolume ?? 0.14;
  const idleVol = props.bgmIdleVolume ?? 0.55;
  const rampSec = 0.3;
  const getBgmVolume = (f: number): number => {
    const sec = f / fps;
    let duckWeight = 0;
    for (const s of props.speechSegments) {
      if (sec >= s.start && sec <= s.end) {
        duckWeight = 1;
        break;
      }
      if (sec >= s.start - rampSec && sec < s.start) {
        duckWeight = Math.max(duckWeight, (sec - (s.start - rampSec)) / rampSec);
      } else if (sec > s.end && sec <= s.end + rampSec) {
        duckWeight = Math.max(duckWeight, 1 - (sec - s.end) / rampSec);
      }
    }
    const baseLevel = idleVol + (duckVol - idleVol) * duckWeight;
    const fadeIn = interpolate(f, [0, 10], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const fadeOut = interpolate(
      f,
      [Math.max(11, durationInFrames - fadeOutFrames), durationInFrames],
      [1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
    return baseLevel * Math.min(fadeIn, fadeOut);
  };

  const hookNode =
    hookStyle === "sharp-frame0" ? (
      <SharpFrame0HookScene
        project={props.project}
        hookBgClip={props.hookBgClip}
        hookText={props.hookText}
        hookSubLabel={props.hookSubLabel}
        hookBounceNumber={props.hookBounceNumber}
        hookCardTopPx={props.hookCardTopPx}
        hookBackdropBlur={props.hookBackdropBlur}
        hookExitFadeFrames={props.hookExitFadeFrames}
        disclaimerTopPx={props.disclaimerTopPx}
        safeZone={safeZone}
        illustrationDisclaimer={props.illustrationDisclaimer}
      />
    ) : (
      <VisualHookScene
        project={props.project}
        hookBgClip={props.hookBgClip}
        hookEyebrow={props.hookEyebrow}
        hookText={props.hookText}
        painAmountTarget={props.painAmountTarget}
        painAmountSuffix={props.painAmountSuffix}
        safeZone={safeZone}
      />
    );

  const interludeNode =
    props.interludeVariant === "confused-guest" ? (
      <ConfusedGuestCard safeZone={safeZone} />
    ) : (
      <BuriedInviteChat safeZone={safeZone} />
    );

  const scene1Node = (
    <RsvpDemoScene
      project={props.project}
      rsvpClip={props.rsvpClip}
      safeZone={safeZone}
      transform={props.scene1Transform}
      highlight={props.scene1Highlight}
      illustrationDisclaimer={props.illustrationDisclaimer}
    />
  );

  const scene2Node = (
    <DashboardZoomScene
      project={props.project}
      dashboardClip={props.dashboardClip}
      safeZone={safeZone}
      transform={props.scene2Transform}
      highlight={props.scene2Highlight}
      floatingToast={props.floatingToast}
      illustrationDisclaimer={props.illustrationDisclaimer}
    />
  );

  const ctaNode = (
    <PainPointCtaScene
      ctaTitle={props.ctaTitle}
      ctaSubtitle={props.ctaSubtitle}
      ctaNote={props.ctaNote}
      domain={props.domain}
      safeZone={safeZone}
    />
  );

  // Tọa độ Sequence tuần tự không chồng lấn (fade-through-cream: 3f fade-out + 3f fade-in trên nền #FAF7F2 -> 0 ghosting)
  const seq1From = 0;
  const seq2From = seq1From + props.hookDurationFrames;
  const seq3From = seq2From + chatFrames;
  const seq4From = seq3From + props.rsvpDurationFrames;
  const seq5From = seq4From + props.dashboardDurationFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: "#FAF7F2" }}>
      {isSequential ? (
        <>
          <Sequence from={seq1From} durationInFrames={props.hookDurationFrames}>
            <SceneCreamGate durationInFrames={props.hookDurationFrames} fadeInFrames={0} fadeOutFrames={3}>
              {hookNode}
            </SceneCreamGate>
          </Sequence>
          {chatFrames > 0 ? (
            <Sequence from={seq2From} durationInFrames={chatFrames}>
              <SceneCreamGate durationInFrames={chatFrames} fadeInFrames={3} fadeOutFrames={3}>
                {interludeNode}
              </SceneCreamGate>
            </Sequence>
          ) : null}
          <Sequence from={seq3From} durationInFrames={props.rsvpDurationFrames}>
            <SceneCreamGate durationInFrames={props.rsvpDurationFrames} fadeInFrames={3} fadeOutFrames={3}>
              {scene1Node}
            </SceneCreamGate>
          </Sequence>
          <Sequence from={seq4From} durationInFrames={props.dashboardDurationFrames}>
            <SceneCreamGate durationInFrames={props.dashboardDurationFrames} fadeInFrames={3} fadeOutFrames={3}>
              {scene2Node}
            </SceneCreamGate>
          </Sequence>
          <Sequence from={seq5From} durationInFrames={props.ctaDurationFrames}>
            <SceneCreamGate durationInFrames={props.ctaDurationFrames} fadeInFrames={3} fadeOutFrames={0}>
              {ctaNode}
            </SceneCreamGate>
          </Sequence>
        </>
      ) : (
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={props.hookDurationFrames}>
            {hookNode}
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />
          {chatFrames > 0 ? (
            <>
              <TransitionSeries.Sequence durationInFrames={chatFrames}>
                {interludeNode}
              </TransitionSeries.Sequence>
              <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />
            </>
          ) : null}
          <TransitionSeries.Sequence durationInFrames={props.rsvpDurationFrames}>
            {scene1Node}
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />
          <TransitionSeries.Sequence durationInFrames={props.dashboardDurationFrames}>
            {scene2Node}
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />
          <TransitionSeries.Sequence durationInFrames={props.ctaDurationFrames}>
            {ctaNode}
          </TransitionSeries.Sequence>
        </TransitionSeries>
      )}

      {/* Phụ đề Faster-Whisper (2-4 từ/nhịp) */}
      <WhisperSubtitlesOverlay
        phrases={props.phrases}
        hideDuringHookFrames={hideSubtitlesBefore}
        hideAfterFrame={ctaStartFrame}
        safeZone={safeZone}
        subtitleBottomPx={props.subtitleBottomPx}
      />

      {/* Voiceover v7 (-14 LUFS) */}
      {props.voFile ? (
        <Audio src={staticFile(`vo/${props.voFile}`)} volume={1.0} />
      ) : null}

      {/* Nhạc nền có Audio Ducking tự động theo voice-timestamps.json + fade-out 1.5s cuối */}
      {props.bgmFile ? (
        <Audio
          src={staticFile(`bgm/${props.bgmFile}`)}
          startFrom={Math.max(0, Math.round((props.bgmStartSec ?? 0) * fps))}
          loop
          volume={getBgmVolume}
        />
      ) : null}

      <SafeZoneOverlay debug={props.debugSafeZone} safeZone={safeZone} />
    </AbsoluteFill>
  );
};
