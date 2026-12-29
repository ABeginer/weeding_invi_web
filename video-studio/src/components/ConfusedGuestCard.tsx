import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_SANS, FONT_SERIF } from "../fonts";
import type { SafeZoneRect } from "./SafeZoneOverlay";

export const ConfusedGuestCard: React.FC<{
  safeZone: SafeZoneRect;
}> = ({ safeZone }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const card1Enter = spring({
    frame,
    fps,
    config: { damping: 17, stiffness: 160, mass: 0.85 },
  });
  const card2Enter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 17, stiffness: 160, mass: 0.85 },
  });
  const questionEnter = spring({
    frame: Math.max(0, frame - 20),
    fps,
    config: { damping: 15, stiffness: 175, mass: 0.8 },
  });

  const maxWrapHeight = Math.min(820, safeZone.height - 130);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#F3EDE4",
        backgroundImage:
          "radial-gradient(circle at 18% 20%, rgba(196, 154, 108, 0.18), transparent 46%), radial-gradient(circle at 84% 82%, rgba(139, 30, 36, 0.11), transparent 52%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: safeZone.top + 28,
          left: safeZone.left + 12,
          width: safeZone.width - 24,
          height: maxWrapHeight,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            padding: "8px 22px",
            borderRadius: 999,
            backgroundColor: "rgba(139, 30, 36, 0.10)",
            border: "1.5px solid rgba(139, 30, 36, 0.25)",
            fontFamily: FONT_SANS,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#8B1E24",
          }}
        >
          Khi gửi chung 1 thiệp
        </div>

        {/* 2 thẻ lịch đối lập cạnh nhau */}
        <div
          style={{
            display: "flex",
            width: "100%",
            gap: 22,
            alignItems: "stretch",
          }}
        >
          {/* Nhà Trai */}
          <div
            style={{
              flex: 1,
              borderRadius: 28,
              backgroundColor: "#FAF7F2",
              border: "2px solid rgba(139, 111, 86, 0.26)",
              boxShadow: "0 18px 42px rgba(58, 39, 28, 0.12)",
              padding: "30px 24px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              transform: `translateY(${interpolate(card1Enter, [0, 1], [28, 0])}px) rotate(-1.6deg)`,
              opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" }),
            }}
          >
            <div
              style={{
                padding: "6px 16px",
                borderRadius: 999,
                backgroundColor: "#8B1E24",
                color: "#FAF7F2",
                fontFamily: FONT_SANS,
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.04em",
              }}
            >
              NHÀ TRAI
            </div>
            <div
              style={{
                marginTop: 22,
                fontFamily: FONT_SERIF,
                fontSize: 54,
                fontWeight: 700,
                color: "#2E2018",
                lineHeight: 1.05,
              }}
            >
              10:30
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: FONT_SANS,
                fontSize: 24,
                fontWeight: 600,
                color: "#6B574B",
              }}
            >
              Chủ nhật · 18/01
            </div>
            <div
              style={{
                marginTop: 18,
                width: "100%",
                paddingTop: 16,
                borderTop: "1.5px dashed rgba(139, 111, 86, 0.30)",
                fontFamily: FONT_SANS,
                fontSize: 25,
                fontWeight: 700,
                color: "#8B1E24",
              }}
            >
              Sảnh Hoa Sen · Q.1
            </div>
            <div
              style={{
                marginTop: 10,
                fontFamily: FONT_SANS,
                fontSize: 19,
                fontWeight: 500,
                color: "#7A6657",
                lineHeight: 1.35,
              }}
            >
              Ông Vũ Minh Quân
              <br />
              Bà Trần Thu Hà
            </div>
          </div>

          {/* Nhà Gái */}
          <div
            style={{
              flex: 1,
              borderRadius: 28,
              backgroundColor: "#FAF7F2",
              border: "2px solid rgba(139, 111, 86, 0.26)",
              boxShadow: "0 18px 42px rgba(58, 39, 28, 0.12)",
              padding: "30px 24px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              transform: `translateY(${interpolate(card2Enter, [0, 1], [32, 0])}px) rotate(1.6deg)`,
              opacity: interpolate(frame, [6, 15], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <div
              style={{
                padding: "6px 16px",
                borderRadius: 999,
                backgroundColor: "#5C4537",
                color: "#FAF7F2",
                fontFamily: FONT_SANS,
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.04em",
              }}
            >
              NHÀ GÁI
            </div>
            <div
              style={{
                marginTop: 22,
                fontFamily: FONT_SERIF,
                fontSize: 54,
                fontWeight: 700,
                color: "#2E2018",
                lineHeight: 1.05,
              }}
            >
              18:00
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: FONT_SANS,
                fontSize: 24,
                fontWeight: 600,
                color: "#6B574B",
              }}
            >
              Thứ bảy · 24/01
            </div>
            <div
              style={{
                marginTop: 18,
                width: "100%",
                paddingTop: 16,
                borderTop: "1.5px dashed rgba(139, 111, 86, 0.30)",
                fontFamily: FONT_SANS,
                fontSize: 25,
                fontWeight: 700,
                color: "#5C4537",
              }}
            >
              Sảnh Ánh Dương · Q.7
            </div>
            <div
              style={{
                marginTop: 10,
                fontFamily: FONT_SANS,
                fontSize: 19,
                fontWeight: 500,
                color: "#7A6657",
                lineHeight: 1.35,
              }}
            >
              Ông Trần Hoàng Nam
              <br />
              Bà Phạm Ngọc Mai
            </div>
          </div>
        </div>

        {/* Thẻ câu hỏi của khách mời (editorial, không nhái Zalo) */}
        <div
          style={{
            marginTop: 12,
            padding: "20px 30px",
            borderRadius: 24,
            backgroundColor: "#2C1E18",
            border: "2px solid rgba(250, 247, 242, 0.22)",
            boxShadow: "0 16px 36px rgba(44, 30, 24, 0.28)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            maxWidth: "94%",
            transform: `translateY(${interpolate(questionEnter, [0, 1], [24, 0])}px) scale(${interpolate(questionEnter, [0, 1], [0.94, 1])})`,
            opacity: interpolate(frame, [18, 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 999,
              backgroundColor: "#C94A38",
              color: "#FAF7F2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FONT_SANS,
              fontSize: 28,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            ?
          </div>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 28,
              fontWeight: 700,
              color: "#FAF7F2",
              lineHeight: 1.3,
            }}
          >
            “Ủa đi tiệc sáng hay tối, sảnh nào vậy bạn?”
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
