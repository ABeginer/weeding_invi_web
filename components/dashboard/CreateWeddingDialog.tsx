"use client";

import * as React from "react";
import Link from "next/link";
import { getPlanLabel, isTemplateAllowedForPlan } from "@/config/plans";
import { ApiError, createWedding } from "@/lib/api";
import type { Wedding } from "@/lib/types";
import { validateWeddingSlug, WEDDING_TEMPLATES } from "@/lib/wedding-slug";
import { getTemplateMeta } from "@/templates/registry";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

interface CreateWeddingDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (wedding: Wedding) => void;
  initialTemplateId?: string;
}

function resolveInitialTemplateId(candidate?: string): string {
  if (candidate && WEDDING_TEMPLATES.some((tpl) => tpl.id === candidate)) {
    return candidate;
  }
  return WEDDING_TEMPLATES[0].id;
}

export function CreateWeddingDialog({
  open,
  onClose,
  onCreated,
  initialTemplateId,
}: CreateWeddingDialogProps) {
  const { showToast } = useToast();
  const [slug, setSlug] = React.useState("");
  const [templateId, setTemplateId] = React.useState<string>(() =>
    resolveInitialTemplateId(initialTemplateId),
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setSlug("");
      setTemplateId(resolveInitialTemplateId(initialTemplateId));
      setSubmitError(null);
    }
  }, [open, initialTemplateId]);

  const selectedTemplate = React.useMemo(
    () => WEDDING_TEMPLATES.find((tpl) => tpl.id === templateId),
    [templateId],
  );
  const requiresUpgrade = Boolean(
    selectedTemplate &&
      selectedTemplate.plan !== "pro" &&
      !isTemplateAllowedForPlan("free", selectedTemplate.plan),
  );
  const isTrialTemplate = Boolean(
    selectedTemplate && selectedTemplate.plan === "pro",
  );

  const slugValidation = React.useMemo(() => {
    if (!slug) return null;
    return validateWeddingSlug(slug);
  }, [slug]);

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubmitError(null);
    setSlug(e.target.value.toLowerCase());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const check = validateWeddingSlug(slug);
    if (!check.valid) {
      setSubmitError(check.error ?? "Đường dẫn thiệp không hợp lệ.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createWedding({
        slug: check.slug,
        templateId,
      });
      showToast("Đã tạo thiệp cưới mới", "success");
      onCreated(created);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onClose();
        window.location.assign("/auth/login");
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : "Không thể tạo thiệp cưới mới.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tạo thiệp cưới mới"
      description="Chọn mẫu thiệp và tên link dễ nhớ cho thiệp cưới của bạn."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-fg">
            Mẫu giao diện ({WEDDING_TEMPLATES.length} mẫu)
          </label>
          <div className="grid max-h-[240px] grid-cols-2 gap-2 overflow-y-auto rounded-xl border border-border bg-bg p-2 sm:grid-cols-3">
            {WEDDING_TEMPLATES.map((tpl) => {
              const isSelected = tpl.id === templateId;
              const meta = getTemplateMeta(tpl.id);
              const thumb = meta?.snapshotImage || meta?.previewImage;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => setTemplateId(tpl.id)}
                  className={
                    isSelected
                      ? "flex cursor-pointer flex-col overflow-hidden rounded-lg border-2 border-[#7A1C24] bg-white text-left shadow-xs"
                      : "flex cursor-pointer flex-col overflow-hidden rounded-lg border border-border bg-surface text-left transition-colors hover:border-[#B89B72]"
                  }
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4EFEA]">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={tpl.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : null}
                    <span className="absolute top-1.5 right-1.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                      {getPlanLabel(tpl.plan)}
                    </span>
                  </div>
                  <span className="truncate px-2 py-1.5 text-[11px] font-semibold text-fg">
                    {tpl.name}
                  </span>
                </button>
              );
            })}
          </div>
          {isTrialTemplate && (
            <p className="rounded-xl border border-[#C8AD7F]/60 bg-[#FAF3E3] px-3 py-2 text-xs text-[#4A3720]">
              Mẫu <strong className="font-semibold">Standard</strong> được dùng thử miễn phí{" "}
              <strong>5 ngày</strong> ngay sau khi tạo (tối đa 10 khách mời &amp; 50 lượt xem link chung).
            </p>
          )}
          {requiresUpgrade && selectedTemplate && (
            <p
              role="alert"
              className="rounded-xl border border-accent/40 bg-accent-soft px-3 py-2 text-xs text-text"
            >
              Mẫu này yêu cầu gói{" "}
              <strong className="font-semibold text-text">{getPlanLabel(selectedTemplate.plan)}</strong>.
              Thiệp mới khởi tạo ở gói Miễn phí — vui lòng chọn một mẫu Miễn phí hoặc xem{" "}
              <Link href="/#bang-gia" className="font-semibold text-text underline">
                Bảng giá nâng cấp
              </Link>
              .
            </p>
          )}
        </div>

        <Input
          label="Tên link thiệp *"
          placeholder="vi-du: minh-anh-2027"
          value={slug}
          onChange={handleSlugChange}
          maxLength={40}
          autoFocus
          error={
            submitError ??
            (slugValidation && !slugValidation.valid ? slugValidation.error : undefined)
          }
          hint={
            slugValidation?.valid
              ? `Tên link hợp lệ — mã thiệp chung: ${slugValidation.slug}`
              : "Chỉ dùng chữ thường không dấu a-z, số 0-9 và dấu gạch ngang (-), dài 3–40 ký tự."
          }
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={submitting}
            disabled={!slugValidation?.valid || requiresUpgrade}
          >
            Tạo thiệp
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
