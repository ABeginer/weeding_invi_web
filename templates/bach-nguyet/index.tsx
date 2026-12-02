"use client";

import * as React from "react";
import {
  FloralPorcelainBase,
  type FloralPorcelainThemeConfig,
} from "../shared/FloralPorcelainBase";
import type { WeddingTemplateProps } from "../types";

const BACH_NGUYET_THEME: FloralPorcelainThemeConfig = {
  id: "bach-nguyet",
  altLabel: "Bạch Nguyệt",
  assetDir: "/templates/bach-nguyet",
  goldRgb: "200, 169, 110",
  defaultDress: ["#23382B", "#C8A96E", "#FAF7F2"],
  palette: {
    primary: "#23382B",
    primaryDark: "#18281E",
    primaryMid: "#2D4637",
    button: "#2E4738",
    muted: "#4A5D50",
    subtle: "#6A8071",
    gold: "#C8A96E",
    goldLight: "#E8D5B5",
    surfaceSoft: "#F3EFE8",
    surface: "#FAF7F2",
    dustCore: "#FFF4D9",
  },
};

export default function BachNguyetTemplate(props: WeddingTemplateProps) {
  return <FloralPorcelainBase {...props} theme={BACH_NGUYET_THEME} />;
}
