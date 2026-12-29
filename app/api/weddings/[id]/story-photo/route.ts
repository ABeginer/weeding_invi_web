import {
  UPLOAD_ALLOWED_MIME_TYPES,
  UPLOAD_MAX_BYTES,
  type AllowedUploadMimeType,
} from "@/config/plans";
import { authRoute, fail, json } from "@/lib/server/http";
import { rateLimit, tooManyRequests } from "@/lib/server/rate-limit";
import {
  buildStoryPhotoStorageKey,
  detectImageMimeFromBytes,
  listStorageKeysByPrefix,
  putPhotoObject,
} from "@/lib/server/storage";
import { getEditableWedding } from "@/lib/server/weddings";
import { getWeddingTrialState } from "@/lib/server/trial";

type Ctx = { params: Promise<{ id: string }> };

function isAllowedMime(value: string): value is AllowedUploadMimeType {
  return (UPLOAD_ALLOWED_MIME_TYPES as readonly string[]).includes(value);
}

export const POST = authRoute<Ctx>(async (req, user, { params }) => {
  const limited = rateLimit(req, `story-photo-upload:${user.id}`, 20, 60_000);
  if (!limited.ok) return tooManyRequests(limited);

  const { id } = await params;
  const wedding = await getEditableWedding(id, user);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);
  if (getWeddingTrialState(wedding).effectivePlan === "free") {
    return fail("Tính năng Chuyện chúng mình dành cho bản dùng thử 5 ngày và gói Standard / Pro.", 403);
  }

  // Giới hạn cứng tối đa 15 ảnh kỷ niệm/thiệp trực tiếp trên R2 để chống rác lưu trữ vô hạn
  const existingStoryKeys = await listStorageKeysByPrefix(
    `weddings/${wedding.id}/story/`,
    16,
  ).catch(() => []);
  if (existingStoryKeys.length >= 15) {
    return fail("Mỗi thiệp chỉ hỗ trợ tối đa 15 ảnh kỷ niệm trong Chuyện chúng mình.", 403);
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return fail("Yêu cầu phải gửi dạng multipart/form-data.");
  }

  const fileEntry = formData.get("file");
  if (
    !fileEntry ||
    typeof fileEntry === "string" ||
    typeof fileEntry.arrayBuffer !== "function"
  ) {
    return fail("Vui lòng chọn file ảnh để tải lên.");
  }

  if (fileEntry.size <= 0) {
    return fail("File ảnh rỗng.");
  }

  if (fileEntry.size > UPLOAD_MAX_BYTES) {
    return fail("Ảnh tải lên vượt quá dung lượng tối đa 5 MB.");
  }

  if (!isAllowedMime(fileEntry.type)) {
    return fail("Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP.");
  }

  const bytes = new Uint8Array(await fileEntry.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(bytes);
  if (!detectedMime) {
    return fail("File không phải ảnh hợp lệ (chỉ nhận JPG, PNG, WebP).");
  }

  const storageKey = buildStoryPhotoStorageKey(wedding.id);
  await putPhotoObject(storageKey, bytes, detectedMime);

  return json({ url: `/media/${storageKey}` });
});
