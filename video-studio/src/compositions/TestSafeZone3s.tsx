import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  REELS_SAFE_ZONE,
  SafeZoneOverlay,
} from "../components/SafeZoneOverlay";
import { FONT_SANS, FONT_SERIF } from "../fonts";

export interface TestSafeZone3sProps {
  debugSafeZone?: boolean;
}

export const TestSafeZone3s: React.FC<TestSafeZone3sProps> = ({
  debugSafeZone = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  });

  const translateY = interpolate(enter, [0, 1], [36, 0]);
  const opacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateRight: "clamp",
  });
  const badgeScale = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 140 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FAF7F2",
        backgroundImage:
          "radial-gradient(circle at 22% 18%, rgba(194, 143, 135, 0.16), transparent 46%), radial-gradient(circle at 78% 76%, rgba(139, 30, 36, 0.10), transparent 48%)",
      }}
    >
      {/* Safe Zone content container */}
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
          padding: "48px 36px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            transform: `scale(${badgeScale})`,
            opacity,
            marginBottom: 34,
            padding: "12px 28px",
            borderRadius: 999,
            border: "1.5px solid rgba(139, 30, 36, 0.28)",
            backgroundColor: "rgba(255, 255, 255, 0.78)",
            fontFamily: FONT_SANS,
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#8B1E24",
          }}
        >
          InviWedd Studio · 1080×1920
        </div>

        <h1
          style={{
            margin: 0,
            transform: `translateY(${translateY}px)`,
            opacity,
            fontFamily: FONT_SANS,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.28,
            color: "#2C2623",
            maxWidth: 740,
          }}
        >
          Thiệp cưới kiểu mới — Chạm để mở
        </h1>

        <div
          style={{
            width: 112,
            height: 2,
            backgroundColor: "#C28F87",
            marginTop: 40,
            marginBottom: 32,
            opacity,
          }}
        />

        <p
          style={{
            margin: 0,
            opacity,
            fontFamily: FONT_SERIF,
            fontSize: 34,
            fontWeight: 600,
            color: "#8B1E24",
            letterSpacing: "0.04em",
          }}
        >
          inviwedd.date
        </p>
      </div>

      <SafeZoneOverlay debug={debugSafeZone} />
    </AbsoluteFill>
  );
};
