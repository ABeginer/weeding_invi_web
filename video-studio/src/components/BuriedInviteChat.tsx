import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_SANS } from "../fonts";
import type { SafeZoneRect } from "./SafeZoneOverlay";

type ChatMessage = {
  id: string;
  sender: string;
  text: string;
  time: string;
  isMine: boolean;
  isInvite?: boolean;
  appearAtFrame: number;
};

const CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "invite",
    sender: "Bạn",
    text: "Thân mời bạn đến dự lễ cưới tụi mình. Xem thiệp mời và địa điểm tại đây nhé!",
    time: "09:12",
    isMine: true,
    isInvite: true,
    appearAtFrame: 0,
  },
  {
    id: "m1",
    sender: "Nhóm công việc",
    text: "Ai cập nhật bảng chi phí quý này giúp mình nha",
    time: "10:04",
    isMine: false,
    appearAtFrame: 12,
  },
  {
    id: "m2",
    sender: "Minh",
    text: "Tối nay đi ăn bún đậu không cả nhà ơi?",
    time: "11:20",
    isMine: false,
    appearAtFrame: 26,
  },
  {
    id: "m3",
    sender: "Hương",
    text: "Gửi lại giúp em file tổng hợp tuần trước với ạ",
    time: "13:45",
    isMine: false,
    appearAtFrame: 40,
  },
  {
    id: "m4",
    sender: "Long",
    text: "Lịch họp chiều mai dời sang 9h30 sáng nha mọi người",
    time: "15:18",
    isMine: false,
    appearAtFrame: 54,
  },
];

export const BuriedInviteChat: React.FC<{
  safeZone: SafeZoneRect;
}> = ({ safeZone }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Đẩy tin nhắn thiệp cưới trôi dần lên mép trên nhưng vẫn ló lại ở giữa cảnh để người xem thấy rõ tin bị chìm
  const scrollShift = interpolate(
    frame,
    [10, Math.min(durationInFrames - 8, 88)],
    [0, -145],
    {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Giảm nhẹ độ nổi của bong bóng thiệp khi bị đẩy xa
  const inviteFade = interpolate(
    frame,
    [22, Math.min(durationInFrames - 6, 86)],
    [1, 0.56],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.9 },
  });

  // Giữ khung chat gọn bên trong vùng an toàn, chừa không gian phía dưới cho phụ đề Faster-Whisper
  const maxChatHeight = Math.min(680, safeZone.height - 230);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#F3EDE4",
        backgroundImage:
          "radial-gradient(circle at 20% 18%, rgba(196, 154, 108, 0.16), transparent 48%), radial-gradient(circle at 82% 84%, rgba(139, 30, 36, 0.10), transparent 52%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: safeZone.top + 18,
          left: safeZone.left + 16,
          width: safeZone.width - 32,
          height: maxChatHeight,
          display: "flex",
          flexDirection: "column",
          borderRadius: 34,
          backgroundColor: "#FAF7F2",
          border: "2px solid rgba(139, 111, 86, 0.22)",
          boxShadow: "0 24px 60px rgba(58, 39, 28, 0.14)",
          overflow: "hidden",
          transform: `translateY(${interpolate(cardEnter, [0, 1], [24, 0])}px)`,
        }}
      >
        {/* Header khung chat trung tính ấm (không dùng logo / giao diện nhái Zalo) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 28px",
            backgroundColor: "#EFE6D9",
            borderBottom: "1.5px solid rgba(139, 111, 86, 0.18)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                backgroundColor: "#D6C4AE",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#4A372B",
                fontFamily: FONT_SANS,
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              H
            </div>
            <div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 26,
                  fontWeight: 700,
                  color: "#33251D",
                  lineHeight: 1.2,
                }}
              >
                Tin nhắn trò chuyện
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 19,
                  fontWeight: 500,
                  color: "#7A6657",
                  marginTop: 2,
                }}
              >
                Hộp thoại đang có tin mới...
              </div>
            </div>
          </div>

          <div
            style={{
              padding: "6px 14px",
              borderRadius: 999,
              backgroundColor: "rgba(139, 30, 36, 0.12)",
              color: "#8B1E24",
              fontFamily: FONT_SANS,
              fontSize: 19,
              fontWeight: 700,
            }}
          >
            Trôi tin
          </div>
        </div>

        {/* Thân hội thoại cuộn đẩy tin mời cưới lên trên */}
        <div
          style={{
            position: "relative",
            flex: 1,
            overflow: "hidden",
            padding: "26px 26px 20px 26px",
          }}
        >
          {/* Gradient mờ mép trên thể hiện tin nhắn bị đẩy khuất */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 110,
              background:
                "linear-gradient(180deg, rgba(250, 247, 242, 0.96) 0%, rgba(250, 247, 242, 0) 100%)",
              zIndex: 4,
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 18,
              transform: `translateY(${scrollShift}px)`,
            }}
          >
            {CHAT_MESSAGES.map((msg) => {
              const localF = frame - msg.appearAtFrame;
              if (localF < 0) return null;
              const msgSpring = msg.isInvite
                ? 1
                : spring({
                    frame: localF,
                    fps,
                    config: { damping: 16, stiffness: 190, mass: 0.75 },
                  });
              const msgOpacity = msg.isInvite
                ? inviteFade
                : interpolate(localF, [0, 6], [0, 1], { extrapolateRight: "clamp" });

              return (
                <div
                  key={msg.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: msg.isMine ? "flex-end" : "flex-start",
                    opacity: msgOpacity,
                    transform: `translateY(${interpolate(msgSpring, [0, 1], [22, 0])}px)`,
                  }}
                >
                  {!msg.isMine ? (
                    <span
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 18,
                        fontWeight: 600,
                        color: "#7A6657",
                        marginBottom: 6,
                        marginLeft: 8,
                      }}
                    >
                      {msg.sender}
                    </span>
                  ) : null}

                  <div
                    style={{
                      maxWidth: "82%",
                      borderRadius: msg.isMine ? "22px 22px 6px 22px" : "22px 22px 22px 6px",
                      padding: msg.isInvite ? "18px 22px" : "16px 22px",
                      backgroundColor: msg.isInvite ? "#7A2021" : "#EAE1D5",
                      color: msg.isInvite ? "#FAF7F2" : "#2D211A",
                      border: msg.isInvite
                        ? "2px solid rgba(196, 154, 108, 0.55)"
                        : "1px solid rgba(139, 111, 86, 0.14)",
                      boxShadow: msg.isInvite
                        ? "0 10px 24px rgba(122, 32, 33, 0.22)"
                        : "0 4px 12px rgba(45, 33, 26, 0.06)",
                    }}
                  >
                    {msg.isInvite ? (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "4px 12px",
                          borderRadius: 999,
                          backgroundColor: "rgba(250, 247, 242, 0.16)",
                          fontFamily: FONT_SANS,
                          fontSize: 17,
                          fontWeight: 700,
                          letterSpacing: "0.04em",
                          marginBottom: 10,
                          color: "#F9E5D2",
                        }}
                      >
                        THIỆP MỜI CƯỚI
                      </div>
                    ) : null}

                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: msg.isInvite ? 25 : 24,
                        fontWeight: msg.isInvite ? 600 : 500,
                        lineHeight: 1.38,
                      }}
                    >
                      {msg.text}
                    </div>

                    <div
                      style={{
                        marginTop: 8,
                        fontFamily: FONT_SANS,
                        fontSize: 16,
                        opacity: 0.72,
                        textAlign: msg.isMine ? "right" : "left",
                      }}
                    >
                      {msg.time}
                      {msg.isInvite ? " · Chưa thấy phản hồi" : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
