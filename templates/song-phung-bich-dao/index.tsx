"use client";

import * as React from "react";
import {
  ImperialSilkBase,
  type ImperialSilkThemeConfig,
} from "../shared/ImperialSilkBase";
import type { WeddingTemplateProps } from "../types";

const SONG_PHUNG_THEME: ImperialSilkThemeConfig = {
  id: "song-phung-bich-dao",
  altLabel: "Song Phụng Bích Đào",
  titleFont: "var(--font-playfair), Georgia, serif",
  defaultGroomName: "Bảo Long",
  defaultBrideName: "Phượng Uyên",
  coverSfx: "open-card",
  dust: {
    color: "#E5CFA0",
    glowColor: "#C69D4B",
    baseDuration: 3.5,
  },
  palette: {
    primary: "#11382A",
    primaryDark: "#0B281E",
    ink: "#163026",
    muted: "#5D6E66",
    gold: "#C69D4B",
    goldLight: "#E5CFA0",
    borderSoft: "#EAE0D8",
    surfaceTint: "#F7ECE6",
    surface: "#FDF8F5",
  },
  defaultDress: [
    { name: "Xanh Ngọc Lục", color: "#11382A" },
    { name: "Hồng Đào Phấn", color: "#F7ECE6" },
    { name: "Vàng Đồng 24K", color: "#C69D4B" },
  ],
  assets: {
    bgDesktop: "/templates/song-phung-bich-dao/bg_desktop.webp",
    bgMobile: "/templates/song-phung-bich-dao/bg_mobile.webp",
    corner: "/templates/song-phung-bich-dao/phoenix_corner.webp",
    waxSeal: "/templates/song-phung-bich-dao/wax_seal_phoenix.webp",
    divider: "/templates/song-phung-bich-dao/divider_phoenix_gold.webp",
    archFrame: "/templates/song-phung-bich-dao/twin_phoenix_arch.webp",
    giftBoxNormal: "/templates/song-phung-bich-dao/gift_box_normal.webp",
    giftBoxGlow: "/templates/song-phung-bich-dao/gift_box_glow.webp",
    giftBoxOpen: "/templates/song-phung-bich-dao/gift_box_open.webp",
  },
};

export default function SongPhungBichDaoTemplate(props: WeddingTemplateProps) {
  return <ImperialSilkBase {...props} theme={SONG_PHUNG_THEME} />;
}
