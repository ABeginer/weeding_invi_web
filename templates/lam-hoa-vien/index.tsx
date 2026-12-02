"use client";

import * as React from "react";
import {
  FloralPorcelainBase,
  type FloralPorcelainThemeConfig,
} from "../shared/FloralPorcelainBase";
import type { WeddingTemplateProps } from "../types";

const LAM_HOA_VIEN_THEME: FloralPorcelainThemeConfig = {
  id: "lam-hoa-vien",
  altLabel: "Lam Hoa Viên",
  assetDir: "/templates/lam-hoa-vien",
  goldRgb: "201, 177, 130",
  defaultDress: ["#1E3557", "#A8C0DB", "#F9FAFC"],
  palette: {
    primary: "#1E3557",
    primaryDark: "#14243D",
    primaryMid: "#24406B",
    button: "#27446E",
    muted: "#4A5D75",
    subtle: "#6B7F99",
    gold: "#C9B182",
    goldLight: "#E8DCB8",
    surfaceSoft: "#EBF1F7",
    surface: "#F9FAFC",
    dustCore: "#FFFFFF",
  },
};

export default function LamHoaVienTemplate(props: WeddingTemplateProps) {
  return <FloralPorcelainBase {...props} theme={LAM_HOA_VIEN_THEME} />;
}
