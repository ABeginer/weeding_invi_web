/**
 * Tiện ích sao chép văn bản & lưu ảnh QR tương thích tốt với In-App Browser
 * (TikTok, Facebook, Zalo, Instagram) và iOS Safari.
 */

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback sang execCommand bên dưới khi WebView chặn Clipboard API
  }

  try {
    if (typeof document === "undefined") return false;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    textarea.style.fontSize = "16px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const result = document.execCommand("copy");
    document.body.removeChild(textarea);
    return result;
  } catch {
    return false;
  }
}

export type SaveQrImageResult = "shared" | "downloaded" | "fallback";

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, base64] = dataUrl.split(",");
    if (!header || !base64) return null;
    const mimeMatch = header.match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : "image/png";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

/**
 * Lưu ảnh mã QR từ `data:image/png;base64,...`:
 * 1. Trên mobile/WebView có Web Share Level 2 (`navigator.canShare({ files })`):
 *    mở hộp thoại Chia sẻ / Lưu ảnh của hệ điều hành (iOS/Android lưu thẳng vào Thư viện ảnh).
 * 2. Fallback `<a download>` cho desktop & trình duyệt cho phép tải trực tiếp.
 * 3. Nếu người dùng huỷ share hoặc WebView chặn tải, trả về `"fallback"` để hiển thị gợi ý nhấn giữ ảnh.
 */
export async function saveQrDataUrlImage(
  dataUrl: string,
  filename: string,
): Promise<SaveQrImageResult> {
  if (!dataUrl || typeof window === "undefined") return "fallback";

  const isCoarsePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  if (isCoarsePointer && typeof navigator !== "undefined" && typeof navigator.share === "function") {
    const blob = dataUrlToBlob(dataUrl);
    if (blob && typeof File !== "undefined") {
      const file = new File([blob], filename, { type: blob.type || "image/png" });
      try {
        if (typeof navigator.canShare !== "function" || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Mã VietQR thanh toán Inviwedd",
          });
          return "shared";
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return "fallback";
        }
        // Tiếp tục thử fallback <a download> bên dưới
      }
    }
  }

  try {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return "downloaded";
  } catch {
    return "fallback";
  }
}
