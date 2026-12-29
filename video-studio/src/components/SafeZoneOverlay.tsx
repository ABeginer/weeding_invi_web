import React from "react";
import { AbsoluteFill } from "remotion";

export const REELS_CANVAS = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

export type SafeZoneRect = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
};

export const REELS_SAFE_ZONE: SafeZoneRect = {
  top: 240,
  bottom: 420,
  left: 80,
  right: 180,
  width: REELS_CANVAS.width - 80 - 180, // 820px
  height: REELS_CANVAS.height - 240 - 420, // 1260px
};

/** Vùng an toàn riêng cho project theo-doi-mo-thiep: x 65..1015 (950px), y 269..1248 (979px) */
export const UNOPENED_REELS_SAFE_ZONE: SafeZoneRect = {
  top: 269,
  bottom: 672,
  left: 65,
  right: 65,
  width: REELS_CANVAS.width - 65 - 65, // 950px
  height: REELS_CANVAS.height - 269 - 672, // 979px
};

export interface SafeZoneOverlayProps {
  debug?: boolean;
  safeZone?: SafeZoneRect;
}

const bandStyle: React.CSSProperties = {
  position: "absolute",
  backgroundColor: "rgba(220, 38, 38, 0.14)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "rgba(185, 28, 28, 0.92)",
  fontFamily: "monospace",
  fontSize: 22,
  fontWeight: 700,
  letterSpacing: "0.06em",
};

export const SafeZoneOverlay: React.FC<SafeZoneOverlayProps> = ({
  debug = false,
  safeZone = REELS_SAFE_ZONE,
}) => {
  if (!debug) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        zIndex: 9999,
      }}
    >
      {/* Top unsafe band */}
      <div
        style={{
          ...bandStyle,
          top: 0,
          left: 0,
          right: 0,
          height: safeZone.top,
        }}
      >
        UNSAFE TOP ({safeZone.top}px)
      </div>

      {/* Bottom unsafe band */}
      <div
        style={{
          ...bandStyle,
          bottom: 0,
          left: 0,
          right: 0,
          height: safeZone.bottom,
        }}
      >
        UNSAFE BOTTOM ({safeZone.bottom}px)
      </div>

      {/* Left unsafe band */}
      <div
        style={{
          ...bandStyle,
          top: safeZone.top,
          bottom: safeZone.bottom,
          left: 0,
          width: safeZone.left,
          writingMode: "vertical-rl",
          fontSize: 18,
        }}
      >
        LEFT {safeZone.left}px
      </div>

      {/* Right unsafe band */}
      <div
        style={{
          ...bandStyle,
          top: safeZone.top,
          bottom: safeZone.bottom,
          right: 0,
          width: safeZone.right,
          writingMode: "vertical-rl",
          fontSize: 20,
        }}
      >
        RIGHT {safeZone.right}px
      </div>

      {/* Inner safe zone frame */}
      <div
        style={{
          position: "absolute",
          top: safeZone.top,
          left: safeZone.left,
          width: safeZone.width,
          height: safeZone.height,
          border: "3px dashed rgba(220, 38, 38, 0.78)",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 14,
            backgroundColor: "rgba(220, 38, 38, 0.85)",
            color: "#FFFFFF",
            fontFamily: "monospace",
            fontSize: 18,
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: 6,
          }}
        >
          SAFE ZONE {safeZone.width}×{safeZone.height}
        </div>
      </div>
    </AbsoluteFill>
  );
};
