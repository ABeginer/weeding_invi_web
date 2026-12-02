"use client";

import * as React from "react";
import { Calendar, Clock, MapPin } from "lucide-react";
import { getEventDirectionsUrl } from "@/lib/events";
import { cn, formatLunarDateClean, formatWeddingDateParts } from "@/lib/utils";
import type { WeddingEvent, WeddingTimelineItem } from "@/lib/wedding-types";
import { buildGoogleCalendarLink, buildMonthCalendarCells } from "./template-utils";
import { useWeddingCountdown } from "./useCountdown";

export interface TemplateSectionTokens {
  accent: string;
  accentFg?: string;
  ink: string;
  muted: string;
  surface?: string;
  border?: string;
  titleFont?: string;
  bodyFont?: string;
}

/**
 * Primitive 1: Hàng chấm màu Dress Code dùng chung (Opt-in cho mọi mẫu hiện tại & tương lai).
 */
export const TemplateDressCodeSwatches = React.memo(function TemplateDressCodeSwatches({
  colors,
  labels,
  borderColor = "rgba(0,0,0,0.12)",
  mutedColor,
  className,
}: {
  colors: readonly string[];
  labels?: readonly string[];
  borderColor?: string;
  mutedColor?: string;
  className?: string;
}) {
  if (colors.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-4", className)}>
      {colors.map((hex, idx) => (
        <div key={`${hex}-${idx}`} className="flex flex-col items-center gap-1.5">
          <span
            className="h-9 w-9 rounded-full shadow-xs"
            style={{
              backgroundColor: hex,
              border: `1.5px solid ${borderColor}`,
            }}
            aria-label={labels?.[idx] ?? hex}
          />
          {labels?.[idx] && (
            <span className="text-[11px]" style={{ color: mutedColor }}>
              {labels[idx]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
});

/**
 * Primitive 2: Danh sách lịch trình tiệc cưới dùng chung.
 */
export const TemplateTimelineList = React.memo(function TemplateTimelineList({
  items,
  tokens,
  className,
}: {
  items: readonly WeddingTimelineItem[];
  tokens: TemplateSectionTokens;
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item, idx) => (
        <div
          key={item.id ?? `${item.time}-${idx}`}
          className="flex items-baseline gap-3 border-b pb-2.5 last:border-b-0 last:pb-0"
          style={{ borderColor: tokens.border ?? "rgba(0,0,0,0.08)" }}
        >
          <span
            className="w-14 shrink-0 text-sm font-semibold tabular-nums"
            style={{ color: tokens.accent }}
          >
            {item.time}
          </span>
          <span
            className="text-sm leading-relaxed"
            style={{ color: tokens.ink, fontFamily: tokens.bodyFont }}
          >
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
});

/**
 * Primitive 3: Danh sách sự kiện & nút chỉ đường Google Maps chuẩn an toàn (`getEventDirectionsUrl`).
 */
export const TemplateEventsList = React.memo(function TemplateEventsList({
  events,
  tokens,
  className,
}: {
  events: readonly WeddingEvent[];
  tokens: TemplateSectionTokens;
  className?: string;
}) {
  if (events.length === 0) return null;
  return (
    <div className={cn("space-y-4", className)}>
      {events.map((ev) => {
        const parts = formatWeddingDateParts(ev.startsAt);
        const lunar = ev.lunarDate ? formatLunarDateClean(ev.lunarDate) : "";
        const mapUrl = getEventDirectionsUrl(ev);
        return (
          <div
            key={ev.id}
            className="rounded-2xl border p-4 sm:p-5 text-center"
            style={{
              backgroundColor: tokens.surface ?? "#FFFFFF",
              borderColor: tokens.border ?? "rgba(0,0,0,0.1)",
            }}
          >
            <h3
              className="text-base sm:text-lg font-medium"
              style={{ color: tokens.ink, fontFamily: tokens.titleFont }}
            >
              {ev.title}
            </h3>
            <div
              className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm"
              style={{ color: tokens.muted, fontFamily: tokens.bodyFont }}
            >
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {parts.time}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {parts.weekday}, {parts.dotDate}
              </span>
            </div>
            {lunar && (
              <p className="mt-1 text-xs italic" style={{ color: tokens.muted }}>
                ({lunar})
              </p>
            )}
            {(ev.venueName || ev.venueAddress) && (
              <div className="mt-2.5 space-y-0.5">
                {ev.venueName && (
                  <p className="text-sm font-semibold" style={{ color: tokens.ink }}>
                    {ev.venueName}
                  </p>
                )}
                {ev.venueAddress && (
                  <p className="text-xs leading-relaxed" style={{ color: tokens.muted }}>
                    {ev.venueAddress}
                  </p>
                )}
              </div>
            )}
            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: tokens.accent,
                  color: tokens.accentFg ?? "#FFFFFF",
                }}
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xem chỉ đường</span>
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
});

const WEEKDAYS_MON = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const WEEKDAYS_SUN = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

/**
 * Primitive 4: Lịch tháng + Đồng hồ đếm ngược + nút Lưu Google Calendar dùng chung.
 */
export const TemplateCalendarGrid = React.memo(function TemplateCalendarGrid({
  dateIso,
  coupleLabel,
  venueLocation,
  tokens,
  mondayFirst = true,
  className,
}: {
  dateIso: string;
  coupleLabel: string;
  venueLocation?: string;
  tokens: TemplateSectionTokens;
  mondayFirst?: boolean;
  className?: string;
}) {
  const parts = formatWeddingDateParts(dateIso);
  const year = Number(parts.year) || new Date().getFullYear();
  const monthNum = Number(parts.month) || 1;
  const targetDay = Number(parts.day) || 1;
  const cells = React.useMemo(
    () => buildMonthCalendarCells(year, monthNum - 1, mondayFirst),
    [year, monthNum, mondayFirst],
  );
  const countdown = useWeddingCountdown(dateIso);
  const gcalUrl = React.useMemo(
    () =>
      buildGoogleCalendarLink({
        title: `Lễ cưới ${coupleLabel}`,
        startIso: dateIso,
        location: venueLocation,
      }),
    [coupleLabel, dateIso, venueLocation],
  );
  const headers = mondayFirst ? WEEKDAYS_MON : WEEKDAYS_SUN;

  return (
    <div className={cn("space-y-5", className)}>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold">
        {headers.map((w) => (
          <div key={w} className="py-1" style={{ color: tokens.muted }}>
            {w}
          </div>
        ))}
        {cells.map((day, idx) => {
          const isWeddingDay = day === targetDay;
          return (
            <div
              key={`${day ?? "blank"}-${idx}`}
              className="flex h-8 items-center justify-center rounded-full text-xs tabular-nums"
              style={
                isWeddingDay
                  ? {
                      backgroundColor: tokens.accent,
                      color: tokens.accentFg ?? "#FFFFFF",
                      fontWeight: 700,
                    }
                  : { color: day ? tokens.ink : "transparent" }
              }
            >
              {day ?? ""}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: "Ngày", value: countdown?.days ?? 0 },
          { label: "Giờ", value: countdown?.hours ?? 0 },
          { label: "Phút", value: countdown?.minutes ?? 0 },
          { label: "Giây", value: countdown?.seconds ?? 0 },
        ].map((box) => (
          <div
            key={box.label}
            className="rounded-xl border py-2.5"
            style={{
              backgroundColor: tokens.surface ?? "#FFFFFF",
              borderColor: tokens.border ?? "rgba(0,0,0,0.08)",
            }}
          >
            <div
              className="text-lg font-semibold tabular-nums"
              style={{ color: tokens.accent, fontFamily: tokens.titleFont }}
            >
              {String(box.value).padStart(2, "0")}
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: tokens.muted }}>
              {box.label}
            </div>
          </div>
        ))}
      </div>

      <div className="text-center">
        <a
          href={gcalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-85"
          style={{
            borderColor: tokens.accent,
            color: tokens.accent,
          }}
        >
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Thêm vào lịch Google</span>
        </a>
      </div>
    </div>
  );
});
