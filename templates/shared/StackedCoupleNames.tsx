"use client";

import * as React from "react";
import {
  SCRIPT_SAFE_STYLE,
  isLongCoupleName,
} from "@/lib/template-typography";
import { cn } from "@/lib/utils";

export interface StackedCoupleNamesProps {
  as?: "h1" | "h2" | "p" | "div";
  groomName: string;
  brideName: string;
  fontFamily: string;
  color?: string;
  ampersandColor?: string;
  className?: string;
  nameClassName?: string;
  ampersandClassName?: string;
  style?: React.CSSProperties;
}

/**
 * Hiển thị tên Cô Dâu & Chú Rể xếp 3 hàng dọc chuẩn "Vườn Thệ Ước":
 *   Hàng 1: Chú rể
 *   Hàng 2: &
 *   Hàng 3: Cô dâu
 * Luôn khóa fontWeight: 400 + fontSynthesis: "none" để chống vỡ nét trên iOS WebKit.
 */
export function StackedCoupleNames({
  as = "h1",
  groomName,
  brideName,
  fontFamily,
  color,
  ampersandColor,
  className,
  nameClassName,
  ampersandClassName,
  style,
}: StackedCoupleNamesProps) {
  const Tag = as;
  const isLong = isLongCoupleName(groomName, brideName);

  return (
    <Tag
      className={cn(
        "flex w-full flex-col items-center text-center font-normal px-2 break-words",
        isLong
          ? "text-[30px] leading-[1.24] sm:text-[36px]"
          : "text-[36px] leading-[1.25] sm:text-[44px]",
        className,
      )}
      style={{
        fontFamily,
        color,
        ...SCRIPT_SAFE_STYLE,
        ...style,
      }}
    >
      <span className={cn("block max-w-full break-words", nameClassName)}>
        {groomName}
      </span>
      <span
        aria-label="và"
        className={cn(
          "my-0.5 block text-[0.58em] leading-none opacity-85",
          ampersandClassName,
        )}
        style={ampersandColor ? { color: ampersandColor } : undefined}
      >
        &amp;
      </span>
      <span className={cn("block max-w-full break-words", nameClassName)}>
        {brideName}
      </span>
    </Tag>
  );
}
