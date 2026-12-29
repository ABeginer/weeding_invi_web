"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { MotionProvider } from "@/components/theme/MotionProvider";
import { TemplateFontScope } from "@/components/theme/TemplateFontScope";
import { playOpenCardSound } from "@/lib/sound-effects";
import {
  InvitationExperienceProvider,
  type InvitationExperienceMode,
} from "@/components/invitation/InvitationExperienceProvider";
import { WeddingContentProvider } from "@/components/invitation/WeddingContentProvider";
import { PreweddingVideoButton } from "@/components/invitation/PreweddingVideoButton";
import type { WeddingTemplateProps } from "./types";
import { THEME_CONFIGS } from "./themed/theme-configs";
import "@/styles/invitation-templates.css";

function TemplateLoadingFallback() {
  return (
    <div
      data-template-loading="true"
      className="flex h-full min-h-[320px] w-full items-center justify-center bg-[#FAF8F5]/90 text-[#5C554E] backdrop-blur-xs"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#B89B72] border-t-transparent" />
        <p className="font-serif text-sm tracking-wide">Đang tải giao diện thiệp...</p>
      </div>
    </div>
  );
}

const DynamicBasic1 = dynamic(() => import("./basic-1"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBachLanLuaNga = dynamic(() => import("./bach-lan-lua-nga"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicRangHongHoangHon = dynamic(() => import("./rang-hong-hoang-hon"), {
  loading: () => <TemplateLoadingFallback />,
});

// Remaining Themed / New Templates
const DynamicPhuongLoanGamDo = dynamic(() => import("./phuong-loan-gam-do"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicThanhMaiNgocLan = dynamic(() => import("./thanh-mai-ngoc-lan"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicSongHyV2Do = dynamic(() => import("./song-hy-v2-do"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicSongPhungBichDao = dynamic(() => import("./song-phung-bich-dao"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicToHongLuaTham = dynamic(() => import("./to-hong-lua-tham"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicVuonkinhXanh = dynamic(() => import("./vuonkinh-xanh"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicVariant = dynamic(() => import("./themed/VariantTemplate").then((mod) => mod.VariantTemplate), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicAnhDaoPhanTuyet = dynamic(() => import("./anh-dao-phan-tuyet"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicYenChiMauDon = dynamic(() => import("./yen-chi-mau-don"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNauToiGian = dynamic(() => import("./nau-toi-gian"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicDoTruyenThong = dynamic(() => import("./do-truyen-thong"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicLongPhung = dynamic(() => import("./long-phung"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicChuSaLongPhung = dynamic(() => import("./chu-sa-long-phung"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBichNgocHoangTrieu = dynamic(() => import("./bich-ngoc-hoang-trieu"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicLongPhungEp4 = dynamic(() => import("./long-phung-ep4"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBachNguyet = dynamic(() => import("./bach-nguyet"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicLamHoaVien = dynamic(() => import("./lam-hoa-vien"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBachTraSuongMai = dynamic(() => import("./bach-tra-suong-mai"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicSongHacKimVan = dynamic(() => import("./song-hac-kim-van"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHacVuLuuLy = dynamic(() => import("./hac-vu-luu-ly"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicDiemPhanKimTo = dynamic(() => import("./diem-phan-kim-to"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicPhiThuyDongDuong = dynamic(() => import("./phi-thuy-dong-duong"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHoPhachMatThu = dynamic(() => import("./ho-phach-mat-thu"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicLamTuNgocSuong = dynamic(() => import("./lam-tu-ngoc-suong"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicTuDangDaKhuc = dynamic(() => import("./tu-dang-da-khuc"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHuyenKimLongPhung = dynamic(() => import("./huyen-kim-long-phung"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHacKimNhatThuc = dynamic(() => import("./hac-kim-nhat-thuc"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicDaYenPhaLe = dynamic(() => import("./da-yen-pha-le"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMacLamKimTuyen = dynamic(() => import("./mac-lam-kim-tuyen"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicDoRuouVang = dynamic(() => import("./do-ruou-vang"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMinimalRed = dynamic(() => import("./minimal-red"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMocHuongNangThu = dynamic(() => import("./moc-huong-nang-thu"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicFloweryWhite = dynamic(() => import("./flowery-white"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBanSacHuongCang = dynamic(() => import("./ban-sac-huong-cang"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicCuuLongHyYen = dynamic(() => import("./cuu-long-hy-yen"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicDaAnhHuongCang = dynamic(() => import("./da-anh-huong-cang"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHaoQuangHuongCang = dynamic(() => import("./hao-quang-huong-cang"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHuongCangDemNeon = dynamic(() => import("./huong-cang-dem-neon"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNhatKyMuaYeu = dynamic(() => import("./nhat-ky-mua-yeu"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMotThoiDeNho = dynamic(() => import("./mot-thoi-de-nho"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicSenNgocTramNam = dynamic(() => import("./sen-ngoc-tram-nam"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicTinhKhoiBanMai = dynamic(() => import("./tinh-khoi-ban-mai"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicPhiaSauAnhNang = dynamic(() => import("./phia-sau-anh-nang"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMotNgayTrongTreo = dynamic(() => import("./mot-ngay-trong-treo"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicTheArchiveOfUs = dynamic(() => import("./the-archive-of-us"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicTungManhKyUc = dynamic(() => import("./tung-manh-ky-uc"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNhungNgayMinhCoNhau = dynamic(() => import("./nhung-ngay-minh-co-nhau"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMuaThuong = dynamic(() => import("./mua-thuong"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicChuyenBayTramNam = dynamic(() => import("./chuyen-bay-tram-nam"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNhatBaoHySu = dynamic(() => import("./nhat-bao-hy-su"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNetVeChungDoi = dynamic(() => import("./net-ve-chung-doi"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicDauSonTrangLich = dynamic(() => import("./dau-son-trang-lich"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHoaNetBinhYen = dynamic(() => import("./hoa-net-binh-yen"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHySacSonVang = dynamic(() => import("./hy-sac-son-vang"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicAnhSangThanhDuong = dynamic(() => import("./anh-sang-thanh-duong"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicThienThanhHoaHue = dynamic(() => import("./thien-thanh-hoa-hue"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicAmApNguyenDuong = dynamic(() => import("./am-ap-nguyen-duong"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicThanhAnTinhKhoi = dynamic(() => import("./thanh-an-tinh-khoi"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBaoHyCoDien = dynamic(() => import("./bao-hy-co-dien"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicChateauJardinIvory = dynamic(() => import("./chateau-jardin-ivory"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHoaiNiemSongHy = dynamic(() => import("./hoai-niem-song-hy"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHySuNhaMeo = dynamic(() => import("./hy-su-nha-meo"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMeoCamRuocDau = dynamic(() => import("./meo-cam-ruoc-dau"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNocNhaMunchkin = dynamic(() => import("./noc-nha-munchkin"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicMeoMuopXomNho = dynamic(() => import("./meo-muop-xom-nho"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicNgaXanhVaRagdoll = dynamic(() => import("./nga-xanh-va-ragdoll"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBengalVaTaiCup = dynamic(() => import("./bengal-va-tai-cup"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicVuonChanhAmalfi = dynamic(() => import("./vuon-chanh-amalfi"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicCoDoCoPhuc = dynamic(() => import("./co-do-co-phuc"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicVuonTraAnhDao = dynamic(() => import("./vuon-tra-anh-dao"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicHopDongTronDoi = dynamic(() => import("./hop-dong-tron-doi"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicWeddingInit = dynamic(() => import("./wedding-init"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicThiepHongTulip = dynamic(() => import("./thiep-hong-tulip"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicLongPhungEp2 = dynamic(() => import("./long-phung-ep2"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicLongPhungEp3 = dynamic(() => import("./long-phung-ep3"), {
  loading: () => <TemplateLoadingFallback />,
});
const DynamicBasic3 = dynamic(() => import("./basic-3"), {
  loading: () => <TemplateLoadingFallback />,
});

export interface TemplatePreviewRendererProps extends WeddingTemplateProps {
  templateId: string;
  experienceMode?: InvitationExperienceMode;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  disableAudio?: boolean;
  enableAutoScroll?: boolean;
}

function TemplatePreviewRendererInner({
  templateId,
  ...props
}: TemplatePreviewRendererProps) {
  const variantMatch = templateId.match(/^(.+)-(v[234])$/);
  if (variantMatch && THEME_CONFIGS[variantMatch[1]]) {
    const baseId = variantMatch[1];
    const variantIndex = Number(variantMatch[2].slice(1)) - 2;
    return (
      <DynamicVariant
        baseId={baseId}
        variantIndex={variantIndex}
        {...props}
      />
    );
  }

  switch (templateId) {
    case "do-ruou-vang":
      return <DynamicDoRuouVang {...props} />;
    case "minimal-red":
      return <DynamicMinimalRed {...props} />;
    case "moc-huong-nang-thu":
    case "moc_huong_nang_thu":
      return <DynamicMocHuongNangThu {...props} />;
    case "flowery-white":
      return <DynamicFloweryWhite {...props} />;
    case "long-phung":
      return <DynamicLongPhung {...props} />;
    case "chu-sa-long-phung":
    case "chu_sa_long_phung":
      return <DynamicChuSaLongPhung {...props} />;
    case "bich-ngoc-hoang-trieu":
    case "bich_ngoc_hoang_trieu":
      return <DynamicBichNgocHoangTrieu {...props} />;
    case "long-phung-ep2":
      return <DynamicLongPhungEp2 {...props} />;
    case "long-phung-ep3":
      return <DynamicLongPhungEp3 {...props} />;
    case "long-phung-ep4":
      return <DynamicLongPhungEp4 {...props} />;
    case "bach-nguyet":
    case "bach_nguyet":
      return <DynamicBachNguyet {...props} />;
    case "lam-hoa-vien":
    case "lam_hoa_vien":
      return <DynamicLamHoaVien {...props} />;
    case "bach-tra-suong-mai":
    case "bach_tra_suong_mai":
      return <DynamicBachTraSuongMai {...props} />;
    case "song-hac-kim-van":
    case "song_hac_kim_van":
      return <DynamicSongHacKimVan {...props} />;
    case "hac-vu-luu-ly":
    case "hac_vu_luu_ly":
      return <DynamicHacVuLuuLy {...props} />;
    case "diem-phan-kim-to":
    case "diem_phan_kim_to":
      return <DynamicDiemPhanKimTo {...props} />;
    case "phi-thuy-dong-duong":
    case "phi_thuy_dong_duong":
      return <DynamicPhiThuyDongDuong {...props} />;
    case "ho-phach-mat-thu":
    case "ho_phach_mat_thu":
      return <DynamicHoPhachMatThu {...props} />;
    case "lam-tu-ngoc-suong":
    case "lam_tu_ngoc_suong":
      return <DynamicLamTuNgocSuong {...props} />;
    case "tu-dang-da-khuc":
    case "tu_dang_da_khuc":
      return <DynamicTuDangDaKhuc {...props} />;
    case "huyen-kim-long-phung":
    case "huyen_kim_long_phung":
      return <DynamicHuyenKimLongPhung {...props} />;
    case "hac-kim-nhat-thuc":
    case "hac_kim_nhat_thuc":
      return <DynamicHacKimNhatThuc {...props} />;
    case "da-yen-pha-le":
    case "da_yen_pha_le":
      return <DynamicDaYenPhaLe {...props} />;
    case "mac-lam-kim-tuyen":
    case "mac_lam_kim_tuyen":
      return <DynamicMacLamKimTuyen {...props} />;
    case "do-truyen-thong":
      return <DynamicDoTruyenThong {...props} />;
    case "nau-toi-gian":
      return <DynamicNauToiGian {...props} />;
    case "yen-chi-mau-don":
    case "yen_chi_mau_don":
      return <DynamicYenChiMauDon {...props} />;
    case "anh-dao-phan-tuyet":
      return <DynamicAnhDaoPhanTuyet {...props} />;
    case "bach-lan-lua-nga":
    case "ritual-gia-tien":
      return <DynamicBachLanLuaNga {...props} />;
    case "rang-hong-hoang-hon":
    case "rang_hong_hoang_hon":
      return <DynamicRangHongHoangHon {...props} />;
    case "phuong-loan-gam-do":
      return <DynamicPhuongLoanGamDo {...props} />;
    case "thanh-mai-ngoc-lan":
    case "thanh_mai_ngoc_lan":
      return <DynamicThanhMaiNgocLan {...props} />;
    case "song-hy-v2-do":
      return <DynamicSongHyV2Do {...props} />;
    case "song-phung-bich-dao":
      return <DynamicSongPhungBichDao {...props} />;
    case "to-hong-lua-tham":
      return <DynamicToHongLuaTham {...props} />;
    case "ban-sac-huong-cang":
    case "ban_sac_huong_cang":
      return <DynamicBanSacHuongCang {...props} />;
    case "cuu-long-hy-yen":
    case "cuu_long_hy_yen":
      return <DynamicCuuLongHyYen {...props} />;
    case "da-anh-huong-cang":
    case "da_anh_huong_cang":
      return <DynamicDaAnhHuongCang {...props} />;
    case "hao-quang-huong-cang":
    case "hao_quang_huong_cang":
      return <DynamicHaoQuangHuongCang {...props} />;
    case "huong-cang-dem-neon":
    case "huong_cang_dem_neon":
      return <DynamicHuongCangDemNeon {...props} />;
    case "nhat-ky-mua-yeu":
    case "nhat_ky_mua_yeu":
      return <DynamicNhatKyMuaYeu {...props} />;
    case "mot-thoi-de-nho":
    case "mot_thoi_de_nho":
      return <DynamicMotThoiDeNho {...props} />;
    case "sen-ngoc-tram-nam":
    case "sen_ngoc_tram_nam":
      return <DynamicSenNgocTramNam {...props} />;
    case "tinh-khoi-ban-mai":
    case "tinh_khoi_ban_mai":
      return <DynamicTinhKhoiBanMai {...props} />;
    case "phia-sau-anh-nang":
    case "phia_sau_anh_nang":
      return <DynamicPhiaSauAnhNang {...props} />;
    case "mot-ngay-trong-treo":
    case "mot_ngay_trong_treo":
      return <DynamicMotNgayTrongTreo {...props} />;
    case "the-archive-of-us":
    case "the_archive_of_us":
      return <DynamicTheArchiveOfUs {...props} />;
    case "tung-manh-ky-uc":
    case "tung_manh_ky_uc":
      return <DynamicTungManhKyUc {...props} />;
    case "nhung-ngay-minh-co-nhau":
    case "nhung_ngay_minh_co_nhau":
      return <DynamicNhungNgayMinhCoNhau {...props} />;
    case "mua-thuong":
    case "mua_thuong":
      return <DynamicMuaThuong {...props} />;
    case "chuyen-bay-tram-nam":
    case "chuyen_bay_tram_nam":
      return <DynamicChuyenBayTramNam {...props} />;
    case "nhat-bao-hy-su":
    case "nhat_bao_hy_su":
      return <DynamicNhatBaoHySu {...props} />;
    case "net-ve-chung-doi":
    case "net_ve_chung_doi":
      return <DynamicNetVeChungDoi {...props} />;
    case "dau-son-trang-lich":
    case "dau_son_trang_lich":
      return <DynamicDauSonTrangLich {...props} />;
    case "hoa-net-binh-yen":
    case "hoa_net_binh_yen":
      return <DynamicHoaNetBinhYen {...props} />;
    case "hy-sac-son-vang":
    case "hy_sac_son_vang":
      return <DynamicHySacSonVang {...props} />;
    case "anh-sang-thanh-duong":
    case "anh_sang_thanh_duong":
      return <DynamicAnhSangThanhDuong {...props} />;
    case "thien-thanh-hoa-hue":
    case "thien_thanh_hoa_hue":
      return <DynamicThienThanhHoaHue {...props} />;
    case "am-ap-nguyen-duong":
    case "am_ap_nguyen_duong":
      return <DynamicAmApNguyenDuong {...props} />;
    case "thanh-an-tinh-khoi":
    case "thanh_an_tinh_khoi":
      return <DynamicThanhAnTinhKhoi {...props} />;
    case "bao-hy-co-dien":
    case "bao_hy_co_dien":
      return <DynamicBaoHyCoDien {...props} />;
    case "chateau-jardin-ivory":
    case "chateau_jardin_ivory":
      return <DynamicChateauJardinIvory {...props} />;
    case "hoai-niem-song-hy":
    case "hoai_niem_song_hy":
      return <DynamicHoaiNiemSongHy {...props} />;
    case "hy-su-nha-meo":
    case "hy_su_nha_meo":
      return <DynamicHySuNhaMeo {...props} />;
    case "meo-cam-ruoc-dau":
    case "meo_cam_ruoc_dau":
      return <DynamicMeoCamRuocDau {...props} />;
    case "noc-nha-munchkin":
    case "noc_nha_munchkin":
      return <DynamicNocNhaMunchkin {...props} />;
    case "meo-muop-xom-nho":
    case "meo_muop_xom_nho":
      return <DynamicMeoMuopXomNho {...props} />;
    case "nga-xanh-va-ragdoll":
    case "nga_xanh_va_ragdoll":
      return <DynamicNgaXanhVaRagdoll {...props} />;
    case "bengal-va-tai-cup":
    case "bengal_va_tai_cup":
      return <DynamicBengalVaTaiCup {...props} />;
    case "vuon-chanh-amalfi":
    case "vuon_chanh_amalfi":
      return <DynamicVuonChanhAmalfi {...props} />;
    case "co-do-co-phuc":
    case "co_do_co_phuc":
      return <DynamicCoDoCoPhuc {...props} />;
    case "vuon-tra-anh-dao":
    case "vuon_tra_anh_dao":
      return <DynamicVuonTraAnhDao {...props} />;
    case "hop-dong-tron-doi":
    case "hop_dong_tron_doi":
      return <DynamicHopDongTronDoi {...props} />;
    case "wedding-init":
    case "wedding_init":
      return <DynamicWeddingInit {...props} />;
    case "thiep-hong-tulip":
    case "thiep_hong_tulip":
      return <DynamicThiepHongTulip {...props} />;
    case "vuonkinh-xanh":
      return <DynamicVuonkinhXanh {...props} />;
    case "basic-1":
      return <DynamicBasic1 {...props} />;
    case "vuon-o-liu":
      return <DynamicBasic1 {...props} />;
    case "basic-3":
      return <DynamicBasic3 {...props} />;

    case "ritual-an-hoi":
    default:
      return <DynamicBasic1 {...props} />;
  }
}

/**
 * Mọi màn hình render template đều đi qua đây (thiệp thật, preview, demo,
 * dashboard, landing), nên đặt LazyMotion và InvitationExperienceProvider ở đây
 * là đủ để `m` luôn có context và toàn bộ 100% template có chung trải nghiệm
 * phát nhạc đồng bộ + Auto-Scroll mượt mà.
 */
function TemplatePreviewRendererImpl(props: TemplatePreviewRendererProps) {
  const {
    onOpenedChange: userOnOpenedChange,
    externalMusicControl,
    experienceMode: explicitExperienceMode,
    scrollContainerRef,
    disableAudio = false,
    enableAutoScroll,
    ...restProps
  } = props;

  const experienceMode: InvitationExperienceMode =
    explicitExperienceMode ??
    (props.mode === "live"
      ? "guest"
      : props.mode === "demo" && !props.contained
        ? "standalone-preview"
        : props.mode === "preview"
          ? "editor"
          : "card-preview");

  const normalizedTemplateId = props.templateId.replace(/_/g, "-");
  const isSilentCoverTemplate =
    normalizedTemplateId === "bao-hy-co-dien" ||
    normalizedTemplateId === "chateau-jardin-ivory" ||
    normalizedTemplateId === "meo-muop-xom-nho" ||
    normalizedTemplateId === "nga-xanh-va-ragdoll" ||
    normalizedTemplateId === "bengal-va-tai-cup" ||
    normalizedTemplateId === "vuon-chanh-amalfi" ||
    normalizedTemplateId === "co-do-co-phuc" ||
    normalizedTemplateId === "vuon-tra-anh-dao" ||
    normalizedTemplateId === "hop-dong-tron-doi" ||
    normalizedTemplateId === "wedding-init" ||
    normalizedTemplateId === "thiep-hong-tulip";

  const handleOpenedChange = React.useCallback(
    (opened: boolean) => {
      if (opened && !isSilentCoverTemplate) {
        playOpenCardSound();
      }
      userOnOpenedChange?.(opened);
    },
    [isSilentCoverTemplate, userOnOpenedChange],
  );

  React.useEffect(() => {
    if (isSilentCoverTemplate) return;
    const handleEnvelopeOpen = () => {
      playOpenCardSound();
    };
    window.addEventListener("inviwedd:open-envelope", handleEnvelopeOpen);
    return () => {
      window.removeEventListener("inviwedd:open-envelope", handleEnvelopeOpen);
    };
  }, [isSilentCoverTemplate]);

  const templateRootRef = React.useRef<HTMLDivElement | null>(null);

  return (
    <TemplateFontScope>
      <MotionProvider>
        <InvitationExperienceProvider
          musicSrc={props.data?.music?.src}
          musicTitle={props.data?.music?.title}
          mode={experienceMode}
          initialOpened={props.isOpened}
          onOpenedChange={handleOpenedChange}
          scrollContainerRef={scrollContainerRef}
          disableAudio={disableAudio}
          enableAutoScroll={enableAutoScroll}
        >
          <div ref={templateRootRef} className="contents">
            <WeddingContentProvider
              data={restProps.data}
              contained={restProps.contained}
              viewport={restProps.viewport}
              mode={restProps.mode}
            >
              <TemplatePreviewRendererInner
                {...restProps}
                onOpenedChange={handleOpenedChange}
                externalMusicControl={externalMusicControl ?? true}
              />
            </WeddingContentProvider>
          </div>
          <PreweddingVideoButton
            videoUrl={props.data?.preWeddingVideoUrl}
            show={props.data?.showPreWeddingVideo !== false}
            isAlbumHidden={(props.data?.hiddenSections ?? []).includes("album")}
            containerRef={templateRootRef}
          />
        </InvitationExperienceProvider>
      </MotionProvider>
    </TemplateFontScope>
  );
}

export const TemplatePreviewRenderer = React.memo(TemplatePreviewRendererImpl);
