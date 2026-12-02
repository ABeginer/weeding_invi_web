"use client";

import * as React from "react";
import {
  ImperialSilkBase,
  type ImperialSilkThemeConfig,
} from "../shared/ImperialSilkBase";
import type { WeddingTemplateProps } from "../types";

const THANH_MAI_THEME: ImperialSilkThemeConfig = {
  id: "thanh-mai-ngoc-lan",
  altLabel: "Thanh Mai Ngọc Lan",
  titleFont: "var(--font-playfair), 'Cormorant Garamond', Georgia, serif",
  defaultGroomName: "Thanh Phong",
  defaultBrideName: "Ngọc Lan",
  coverSfx: "silk",
  dust: {
    color: "#D4C28D",
    glowColor: "#A8894B",
    baseDuration: 3.8,
  },
  palette: {
    primary: "#1E3D2E",
    primaryDark: "#14291F",
    ink: "#21332A",
    muted: "#5B6D62",
    gold: "#A8894B",
    goldLight: "#D4C28D",
    borderSoft: "#D6DFCE",
    surfaceTint: "#E8EDE5",
    surface: "#F6F8F4",
  },
  defaultDress: [
    { name: "Xanh Rừng Ngọc", color: "#1E3D2E" },
    { name: "Vàng Cổ Điển", color: "#A8894B" },
    { name: "Trắng Ngà Lụa", color: "#E8EDE5" },
  ],
  assets: {
    bgDesktop: "/templates/thanh-mai-ngoc-lan/bg_desktop.webp",
    bgMobile: "/templates/thanh-mai-ngoc-lan/bg_mobile.webp",
    corner: "/templates/thanh-mai-ngoc-lan/mai_lan_corner.webp",
    waxSeal: "/templates/thanh-mai-ngoc-lan/wax_seal_jade.webp",
    divider: "/templates/thanh-mai-ngoc-lan/divider_mai_lan.webp",
    archFrame: "/templates/thanh-mai-ngoc-lan/mai_lan_arch_frame.webp",
    giftBoxNormal: "/templates/thanh-mai-ngoc-lan/gift_box_normal.webp",
    giftBoxGlow: "/templates/thanh-mai-ngoc-lan/gift_box_glow.webp",
    giftBoxOpen: "/templates/thanh-mai-ngoc-lan/gift_box_open.webp",
  },
};

export default function ThanhMaiNgocLanTemplate(props: WeddingTemplateProps) {
  return <ImperialSilkBase {...props} theme={THANH_MAI_THEME} />;
}
