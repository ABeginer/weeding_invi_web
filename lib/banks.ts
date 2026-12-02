export interface VietnamBankInfo {
  bin: string;
  shortName: string;
  name: string;
}

export const VIETNAM_BANKS: readonly VietnamBankInfo[] = [
  { bin: "970422", shortName: "MB Bank", name: "Ngân hàng TMCP Quân đội (MB Bank)" },
  { bin: "970436", shortName: "Vietcombank", name: "Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)" },
  { bin: "970407", shortName: "Techcombank", name: "Ngân hàng TMCP Kỹ thương Việt Nam (Techcombank)" },
  { bin: "970415", shortName: "VietinBank", name: "Ngân hàng TMCP Công thương Việt Nam (VietinBank)" },
  { bin: "970418", shortName: "BIDV", name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)" },
  { bin: "970405", shortName: "Agribank", name: "Ngân hàng Nông nghiệp và Phát triển Nông thôn (Agribank)" },
  { bin: "970416", shortName: "ACB", name: "Ngân hàng TMCP Á Châu (ACB)" },
  { bin: "970432", shortName: "VPBank", name: "Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)" },
  { bin: "970423", shortName: "TPBank", name: "Ngân hàng TMCP Tiên Phong (TPBank)" },
  { bin: "970403", shortName: "Sacombank", name: "Ngân hàng TMCP Sài Gòn Thương Tín (Sacombank)" },
  { bin: "970437", shortName: "HDBank", name: "Ngân hàng TMCP Phát triển TP.HCM (HDBank)" },
  { bin: "970441", shortName: "VIB", name: "Ngân hàng TMCP Quốc tế Việt Nam (VIB)" },
  { bin: "970443", shortName: "SHB", name: "Ngân hàng TMCP Sài Gòn - Hà Nội (SHB)" },
  { bin: "970431", shortName: "Eximbank", name: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam (Eximbank)" },
  { bin: "970426", shortName: "MSB", name: "Ngân hàng TMCP Hàng Hải Việt Nam (MSB)" },
  { bin: "970448", shortName: "OCB", name: "Ngân hàng TMCP Phương Đông (OCB)" },
  { bin: "970449", shortName: "LPBank", name: "Ngân hàng TMCP Lộc Phát Việt Nam (LPBank)" },
  { bin: "970440", shortName: "SeABank", name: "Ngân hàng TMCP Đông Nam Á (SeABank)" },
  { bin: "970428", shortName: "Nam A Bank", name: "Ngân hàng TMCP Nam Á (Nam A Bank)" },
  { bin: "970414", shortName: "OCEANBANK / MBV", name: "Ngân hàng TNHH MTV Việt Nam Hiện Đại (MBV)" },
  { bin: "970406", shortName: "DongA Bank", name: "Ngân hàng TMCP Đông Á (DongA Bank)" },
  { bin: "970425", shortName: "ABBANK", name: "Ngân hàng TMCP An Bình (ABBANK)" },
  { bin: "970427", shortName: "VietABank", name: "Ngân hàng TMCP Việt Á (VietABank)" },
  { bin: "970433", shortName: "VietBank", name: "Ngân hàng TMCP Việt Nam Thương Tín (VietBank)" },
  { bin: "970454", shortName: "BVBank", name: "Ngân hàng TMCP Bản Việt (BVBank)" },
  { bin: "970452", shortName: "KienlongBank", name: "Ngân hàng TMCP Kiên Long (KienlongBank)" },
  { bin: "970409", shortName: "Bac A Bank", name: "Ngân hàng TMCP Bắc Á (Bac A Bank)" },
  { bin: "970412", shortName: "PVcomBank", name: "Ngân hàng TMCP Đại Chúng Việt Nam (PVcomBank)" },
  { bin: "970424", shortName: "Shinhan Bank", name: "Ngân hàng TNHH MTV Shinhan Việt Nam" },
  { bin: "970458", shortName: "UOB", name: "Ngân hàng TNHH MTV UOB Việt Nam" },
  { bin: "970462", shortName: "Kookmin Bank", name: "Ngân hàng Kookmin Việt Nam" },
  { bin: "422589", shortName: "CIMB", name: "Ngân hàng TNHH MTV CIMB Việt Nam" },
  { bin: "546034", shortName: "CAKE by VPBank", name: "Ngân hàng số CAKE by VPBank" },
  { bin: "546035", shortName: "Ubank by VPBank", name: "Ngân hàng số Ubank by VPBank" },
  { bin: "963388", shortName: "Timo", name: "Ngân hàng số Timo by BVBank" },
] as const;

const BANK_BY_BIN = new Map<string, VietnamBankInfo>(
  VIETNAM_BANKS.map((bank) => [bank.bin, bank]),
);

/**
 * Chuyển mã BIN 6 số (ví dụ `970422`) sang tên ngân hàng thân thiện cho người dùng.
 */
export function resolveVietnamBankName(binOrName?: string | null): string {
  const raw = binOrName?.trim();
  if (!raw) return "VietQR (payOS)";
  const exact = BANK_BY_BIN.get(raw);
  if (exact) return exact.shortName;
  return raw;
}

export function findVietnamBank(binOrName?: string | null): VietnamBankInfo | null {
  const raw = binOrName?.trim();
  if (!raw) return null;
  const byBin = BANK_BY_BIN.get(raw);
  if (byBin) return byBin;
  const lower = raw.toLowerCase();
  return (
    VIETNAM_BANKS.find(
      (b) =>
        b.shortName.toLowerCase() === lower ||
        b.name.toLowerCase().includes(lower) ||
        lower.includes(b.shortName.toLowerCase()),
    ) ?? null
  );
}

/**
 * Tự động tạo URL ảnh VietQR chính chủ (`img.vietqr.io`) từ tên/mã BIN ngân hàng + STK.
 */
export function buildVietQrImageUrl(
  bankBinOrName?: string | null,
  accountNumber?: string | null,
  accountName?: string | null,
): string | null {
  const bank = findVietnamBank(bankBinOrName);
  const cleanAcc = (accountNumber ?? "").replace(/[^0-9a-zA-Z]/g, "").trim();
  if (!bank || cleanAcc.length < 4) return null;
  const params = new URLSearchParams();
  if (accountName?.trim()) {
    params.set("accountName", accountName.trim());
  }
  const qs = params.toString();
  return `https://img.vietqr.io/image/${bank.bin}-${encodeURIComponent(cleanAcc)}-compact2.png${qs ? `?${qs}` : ""}`;
}
