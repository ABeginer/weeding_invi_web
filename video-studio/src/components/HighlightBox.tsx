import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_SANS } from "../fonts";

export type HighlightBoxProps = {
  /** Tọa độ theo canvas 1080×1920 */
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  label?: string;
  labelAlign?: "left" | "right" | "center" | "inline-right";
  /** Tọa độ tuyệt đối (canvas 1080×1920) để tách pill nhãn ra vùng trống, tránh che chip / badge UI */
  labelPosition?: { x: number; y: number };
  accentColor?: string;
};

export const HighlightBox: React.FC<HighlightBoxProps> = ({
  x,
  y,
  width,
  height,
  startFrame,
  endFrame,
  label,
  labelAlign = "left",
  labelPosition,
  accentColor = "#E85D4A",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame || frame > endFrame) {
    return null;
  }

  const localFrame = frame - startFrame;
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.8 },
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(startFrame, endFrame - 8), endFrame],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const pulse = 1 + 0.014 * Math.sin((localFrame / fps) * Math.PI * 3.5);
  const scale = interpolate(enter, [0, 1], [0.92, 1]) * pulse;
  const opacity = Math.min(interpolate(enter, [0, 1], [0, 1]), fadeOut);

  const labelStyle: React.CSSProperties = {
    position: "absolute",
    backgroundColor: accentColor,
    color: "#FAF7F2",
    fontFamily: FONT_SANS,
    fontSize: 22,
    fontWeight: 700,
    padding: "7px 18px",
    borderRadius: 999,
    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.24)",
    whiteSpace: "nowrap",
    pointerEvents: "none",
  };

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width,
          height,
          borderRadius: 22,
          border: `5px solid ${accentColor}`,
          backgroundColor: "rgba(232, 93, 74, 0.10)",
          boxShadow: `0 0 0 4px rgba(250, 247, 242, 0.45), 0 12px 32px rgba(232, 93, 74, 0.34)`,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          opacity,
          pointerEvents: "none",
          boxSizing: "border-box",
        }}
      >
        {label && !labelPosition ? (
          <div
            style={{
              ...labelStyle,
              ...(labelAlign === "inline-right"
                ? { left: "calc(100% + 14px)", top: "50%", transform: "translateY(-50%)" }
                : labelAlign === "right"
                  ? { top: -50, right: 0 }
                  : labelAlign === "center"
                    ? { top: -50, left: "50%", transform: "translateX(-50%)" }
                    : { top: -50, left: 14 }),
            }}
          >
            {label}
          </div>
        ) : null}
      </div>

      {label && labelPosition ? (
        <div
          style={{
            ...labelStyle,
            left: labelPosition.x,
            top: labelPosition.y,
            opacity,
            transform: `translateY(${interpolate(enter, [0, 1], [8, 0])}px)`,
            zIndex: 42,
          }}
        >
          {label}
        </div>
      ) : null}
    </>
  );
};
