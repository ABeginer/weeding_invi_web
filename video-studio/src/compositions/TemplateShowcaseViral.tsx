import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import {
  REELS_SAFE_ZONE,
  SafeZoneOverlay,
} from "../components/SafeZoneOverlay";
import { FONT_SANS, FONT_SERIF } from "../fonts";

export type ViralClipItem = {
  file: string;
  durationInFrames: number;
  startFrom?: number;
  focalX?: number;
  focalY?: number;
  zoomFrom?: number;
  zoomTo?: number;
};

export type TemplateShowcaseViralProps = {
  slug: string;
  templateName: string;
  domain: string;
  hookText: string;
  bgmFile: string;
  bgmStartSec?: number;
  hookClip: ViralClipItem;
  progressionClips: ViralClipItem[];
  ctaDurationInFrames: number;
  transitionFrames: number;
  debugSafeZone?: boolean;
};

export const DEFAULT_VIRAL_PROPS: TemplateShowcaseViralProps = {
  slug: "nhat-ky-mua-yeu",
  templateName: "Nhật Ký Mùa Yêu",
  domain: "inviwedd.date",
  hookText: "Thiệp cưới gửi qua Zalo nhưng chạm là mở cả câu chuyện",
  bgmFile: "nhat-ky-mua-yeu-acoustic.mp3",
  bgmStartSec: 18,
  hookClip: {
    file: "01-hook.mp4",
    durationInFrames: 87, // ~2.9s (overlap 12f with clip 2 -> net 2.5s)
    startFrom: 8,
    focalX: 50,
    focalY: 46,
    zoomFrom: 1.0,
    zoomTo: 1.05,
  },
  progressionClips: [
    {
      file: "02-story-pull.mp4",
      durationInFrames: 96,
      startFrom: 0,
      focalX: 50,
      focalY: 48,
      zoomFrom: 1.0,
      zoomTo: 1.08,
    },
    {
      file: "03-calendar-washi.mp4",
      durationInFrames: 84,
      startFrom: 0,
      focalX: 50,
      focalY: 50,
      zoomFrom: 1.0,
      zoomTo: 1.07,
    },
    {
      file: "04-gift-kraft.mp4",
      durationInFrames: 96,
      startFrom: 0,
      focalX: 50,
      focalY: 46,
      zoomFrom: 1.0,
      zoomTo: 1.08,
    },
    {
      file: "05-rsvp.mp4",
      durationInFrames: 96,
      startFrom: 0,
      focalX: 50,
      focalY: 44,
      zoomFrom: 1.0,
      zoomTo: 1.07,
    },
    {
      file: "06-album-lightbox.mp4",
      durationInFrames: 90,
      startFrom: 0,
      focalX: 50,
      focalY: 48,
      zoomFrom: 1.0,
      zoomTo: 1.08,
    },
  ],
  ctaDurationInFrames: 75, // 2.5s
  transitionFrames: 12,
  debugSafeZone: false,
};

export function computeViralTotalFrames(props: TemplateShowcaseViralProps): number {
  const numTransitions = 1 + props.progressionClips.length; // hook->c2, c2->c3... last->CTA
  const sumDurations =
    props.hookClip.durationInFrames +
    props.progressionClips.reduce((acc, c) => acc + c.durationInFrames, 0) +
    props.ctaDurationInFrames;
  return Math.max(90, sumDurations - numTransitions * props.transitionFrames);
}

const ZoomedMicroClip: React.FC<{
  slug: string;
  clip: ViralClipItem;
}> = ({ slug, clip }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const scale = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [clip.zoomFrom ?? 1.0, clip.zoomTo ?? 1.08],
    {
      easing: Easing.inOut(Easing.sin),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#F6EFE2", overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(`clips/${slug}/${clip.file}`)}
        startFrom={clip.startFrom ?? 0}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale})`,
          transformOrigin: `${clip.focalX ?? 50}% ${clip.focalY ?? 50}%`,
        }}
      />
    </AbsoluteFill>
  );
};

const HookScene: React.FC<{
  slug: string;
  clip: ViralClipItem;
  hookText: string;
}> = ({ slug, clip, hookText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.85 },
  });
  const translateY = interpolate(enter, [0, 1], [28, 0]);

  // Hiện từ 0.0s đến 1.8s (frame 0..54), fade-out nhanh 0.2s (6 frames: 48..54) trước khi bìa mở lộ tên cặp đôi ở 00:02
  const hookEndFrame = Math.round(1.8 * fps); // 54 frames
  const fadeOutDuration = Math.round(0.2 * fps); // 6 frames
  const fadeIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [hookEndFrame - fadeOutDuration, hookEndFrame],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const textOpacity = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill>
      <ZoomedMicroClip slug={slug} clip={clip} />

      {/* Subtle warm top scrim so Hook text pops cleanly */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 700,
          background:
            "linear-gradient(180deg, rgba(62, 39, 30, 0.52) 0%, rgba(62, 39, 30, 0.28) 55%, rgba(62, 39, 30, 0) 100%)",
          opacity: textOpacity,
        }}
      />

      {/* Hook text strictly inside Facebook Reels Safe Zone (warm vintage brown frosted glass) */}
      <div
        style={{
          position: "absolute",
          top: REELS_SAFE_ZONE.top + 18,
          left: REELS_SAFE_ZONE.left,
          width: REELS_SAFE_ZONE.width,
          display: "flex",
          justifyContent: "center",
          opacity: textOpacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(62, 39, 30, 0.85)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border: "1.5px solid rgba(250, 247, 242, 0.26)",
            borderRadius: 24,
            padding: "24px 32px",
            boxShadow: "0 16px 38px rgba(42, 26, 20, 0.28)",
            maxWidth: 790,
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 44,
              fontWeight: 700,
              lineHeight: 1.32,
              color: "#FAF7F2",
              letterSpacing: "-0.01em",
            }}
          >
            {hookText}
          </p>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const QuickCtaScene: React.FC<{
  templateName: string;
  domain: string;
}> = ({ templateName, domain }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.9 },
  });
  const translateY = interpolate(enter, [0, 1], [26, 0]);
  const opacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FAF7F2",
        backgroundImage:
          "radial-gradient(circle at 26% 24%, rgba(196, 154, 108, 0.16), transparent 46%), radial-gradient(circle at 76% 74%, rgba(184, 80, 66, 0.12), transparent 50%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: REELS_SAFE_ZONE.top,
          left: REELS_SAFE_ZONE.left,
          width: REELS_SAFE_ZONE.width,
          height: REELS_SAFE_ZONE.height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 28px",
          boxSizing: "border-box",
          opacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontFamily: FONT_SERIF,
            fontSize: 82,
            fontWeight: 700,
            lineHeight: 1.16,
            color: "#8B1E24",
            letterSpacing: "0.01em",
          }}
        >
          {templateName}
        </h1>

        <div
          style={{
            width: 120,
            height: 2,
            backgroundColor: "#C49A6C",
            marginTop: 34,
            marginBottom: 30,
          }}
        />

        <p
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 40,
            fontWeight: 600,
            color: "#3B2C22",
            letterSpacing: "0.03em",
          }}
        >
          {domain}
        </p>
      </div>
    </AbsoluteFill>
  );
};

export const TemplateShowcaseViral: React.FC<TemplateShowcaseViralProps> = (
  props,
) => {
  const { durationInFrames, fps } = useVideoConfig();
  const fadeOutFrames = Math.round(1.5 * fps); // 1.5s = 45 frames
  const transitionTiming = linearTiming({
    durationInFrames: props.transitionFrames,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#FAF7F2" }}>
      <TransitionSeries>
        {/* 1. Hook (0.0s - 2.5s) */}
        <TransitionSeries.Sequence
          durationInFrames={props.hookClip.durationInFrames}
        >
          <HookScene
            slug={props.slug}
            clip={props.hookClip}
            hookText={props.hookText}
          />
        </TransitionSeries.Sequence>

        {/* 2. Progression (2.5s - 16.5s) */}
        {props.progressionClips.map((clip, index) => (
          <React.Fragment key={clip.file}>
            <TransitionSeries.Transition
              presentation={
                index % 2 === 0
                  ? fade()
                  : slide({ direction: "from-bottom" })
              }
              timing={transitionTiming}
            />
            <TransitionSeries.Sequence durationInFrames={clip.durationInFrames}>
              <ZoomedMicroClip slug={props.slug} clip={clip} />
            </TransitionSeries.Sequence>
          </React.Fragment>
        ))}

        {/* 3. Quick CTA (16.5s - 19.0s) */}
        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />
        <TransitionSeries.Sequence
          durationInFrames={props.ctaDurationInFrames}
        >
          <QuickCtaScene
            templateName={props.templateName}
            domain={props.domain}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* BGM with bgmStartSec offset and 1.5s smooth fade-out inside Remotion */}
      {props.bgmFile ? (
        <Audio
          src={staticFile(`bgm/${props.bgmFile}`)}
          startFrom={Math.max(0, Math.round((props.bgmStartSec ?? 0) * fps))}
          loop
          volume={(f) =>
            interpolate(
              f,
              [
                0,
                9,
                Math.max(10, durationInFrames - fadeOutFrames),
                durationInFrames,
              ],
              [0, 0.78, 0.78, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )
          }
        />
      ) : null}

      <SafeZoneOverlay debug={props.debugSafeZone} />
    </AbsoluteFill>
  );
};
