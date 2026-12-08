/**
 * Kiểm tra xem người dùng có đang mở link trong trình duyệt nhúng (in-app WebView)
 * của Zalo, Facebook, Messenger, TikTok, Instagram, LINE hay không.
 * Tách riêng khỏi `lib/export-boarding-pass.ts` để không kéo `qrcode` + Canvas 2D
 * vào bundle của trang chủ, danh mục và trang tạo thiệp.
 */
export function isEmbeddedInAppBrowser(customUa?: string): boolean {
  const ua = (
    customUa ??
    (typeof navigator !== "undefined" ? navigator.userAgent || navigator.vendor || "" : "")
  ).toLowerCase();
  if (!ua) return false;
  return /zalo|fbav|fb_iab|fban|messenger|bytedance|tiktok|musical_ly|instagram|\bline\//i.test(ua);
}

/**
 * Kiểm tra xem người dùng có đang duyệt trên in-app browser (Zalo, Messenger, Facebook)
 * hoặc iOS Safari nơi thẻ `<a download>` thường bị chặn tự động tải file hay không.
 */
export function isInAppBrowserOrIos(customUa?: string): boolean {
  const ua = (
    customUa ??
    (typeof navigator !== "undefined" ? navigator.userAgent || navigator.vendor || "" : "")
  ).toLowerCase();
  if (!ua) return false;
  const isIos = /iphone|ipad|ipod/.test(ua);
  return isEmbeddedInAppBrowser(ua) || isIos;
}
