"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Gift,
  GripVertical,
  LayoutTemplate,
  Loader2,
  Lock,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  getPhotoLimitMessage,
  getPlanLabel,
  isTemplateAllowedForPlan,
} from "@/config/plans";
import { ApiError, deletePhoto, deleteWedding, updateWedding, uploadPhoto, uploadStoryPhoto } from "@/lib/api";
import { buildVietQrImageUrl, VIETNAM_BANKS } from "@/lib/banks";
import { getWeddingTrialState } from "@/lib/server/trial";
import { compressImage, formatSavedSize } from "@/lib/image/compress";
import {
  GIFT_ACCOUNT_MAX_LENGTH,
  GIFT_TEXT_MAX_LENGTH,
  NAME_MAX_LENGTH,
  QUOTE_MAX_LENGTH,
  type PhotoSlot,
  type WeddingContent,
  type WeddingDetail,
  type WeddingPhoto,
  toIsoPlus07,
} from "@/lib/types";
import { cn, formatWeddingDateParts } from "@/lib/utils";
import { getTemplateSections, SECTION_LABELS } from "@/config/template-sections";
import { TEMPLATE_REGISTRY } from "@/templates/registry";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Input, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { CollaboratorsCard } from "./CollaboratorsCard";
import { MusicEditor } from "./MusicEditor";

interface WeddingInfoEditorProps {
  wedding: WeddingDetail;
  draftContent: WeddingContent;
  draftTemplateId: string;
  photos: WeddingPhoto[];
  isDirty: boolean;
  saving: boolean;
  saveError: string | null;
  fieldErrors: Record<string, string>;
  onDraftChange: (next: WeddingContent) => void;
  onTemplateChange: (nextTemplateId: string) => void;
  onPhotosStateChange: (
    nextPhotos: WeddingPhoto[],
    serverContent?: WeddingContent,
  ) => void;
  onSave: () => Promise<boolean>;
  onResetDraft: () => void;
  onDeleted: () => void;
  onOpenUpgrade?: (plan: "pro" | "vip") => void;
  onSlugChanged?: (nextSlug: string) => void;
  activeSubTab?: "basic" | "layout" | "gift" | "music";
  onSubTabChange?: (next: "basic" | "layout" | "gift" | "music") => void;
}

/**
 * Chuyển chuỗi ISO (+07:00 hoặc Z) sang giá trị YYYY-MM-DDTHH:mm giờ Việt Nam cho input datetime-local.
 */
export function toDatetimeLocalVn(isoString: string): string {
  const iso = toIsoPlus07(isoString);
  const directMatch = iso.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return directMatch ? directMatch[1] : "";
}

const TEMPLATE_THEME_FILTERS = [
  "Tất cả",
  "Thanh lịch",
  "Cổ điển",
  "Tối giản",
  "Hiện đại",
  "Lãng mạn",
  "Truyền thống",
];

interface PickerTemplate {
  id: string;
  name: string;
  subtitle: string;
  plan: "free" | "pro" | "vip";
  isPlaceholder?: boolean;
  styleTags?: string[];
  thumbnail?: string;
}

export function WeddingInfoEditor({
  wedding,
  draftContent,
  draftTemplateId,
  photos,
  isDirty,
  saving,
  saveError,
  fieldErrors,
  onDraftChange,
  onTemplateChange,
  onPhotosStateChange,
  onSave,
  onResetDraft,
  onDeleted,
  onOpenUpgrade,
  onSlugChanged,
  activeSubTab: controlledSubTab,
  onSubTabChange,
}: WeddingInfoEditorProps) {
  const { showToast } = useToast();
  const [slugDraft, setSlugDraft] = React.useState(wedding.slug);
  const [savingSlug, setSavingSlug] = React.useState(false);
  const [slugError, setSlugError] = React.useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [qrBusySlot, setQrBusySlot] = React.useState<"gift-groom" | "gift-bride" | null>(
    null,
  );
  const [qrError, setQrError] = React.useState<string | null>(null);
  const [nameConfirmOpen, setNameConfirmOpen] = React.useState(false);
  const [uploadingStoryIndex, setUploadingStoryIndex] = React.useState<number | null>(null);

  const [templatePickerOpen, setTemplatePickerOpen] = React.useState(false);
  const [templateQuery, setTemplateQuery] = React.useState("");
  const [templateTheme, setTemplateTheme] = React.useState("Tất cả");

  const selectedTemplate = TEMPLATE_REGISTRY.find((tpl) => tpl.id === draftTemplateId);
  const selectedName = selectedTemplate?.name;
  const selectedSubtitle = selectedTemplate?.subtitle;
  const selectedPlan = selectedTemplate?.plan;

  const pickerTemplates = React.useMemo<PickerTemplate[]>(() => {
    return TEMPLATE_REGISTRY.filter(
      (tpl) => !tpl.isPrivate || tpl.id === draftTemplateId,
    ).map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      subtitle: tpl.subtitle,
      plan: tpl.plan,
      isPlaceholder: tpl.isPlaceholder,
      styleTags: tpl.styleTags,
      thumbnail: tpl.snapshotImage || tpl.previewImage,
    }));
  }, [draftTemplateId]);

  const filteredTemplates = pickerTemplates.filter((tpl) => {
    const searchable = [tpl.name, tpl.subtitle ?? "", ...(tpl.styleTags ?? [])]
      .join(" ")
      .toLowerCase();
    if (
      templateQuery.trim() &&
      !searchable.includes(templateQuery.trim().toLowerCase())
    ) {
      return false;
    }
    if (templateTheme === "Tất cả") return true;
    return searchable.includes(templateTheme.toLowerCase());
  });
  const groomQrInputRef = React.useRef<HTMLInputElement | null>(null);
  const brideQrInputRef = React.useRef<HTMLInputElement | null>(null);

  const groomQrPhoto = React.useMemo(
    () => photos.find((p) => p.kind === "gift" && p.position === 0) ?? null,
    [photos],
  );
  const brideQrPhoto = React.useMemo(
    () => photos.find((p) => p.kind === "gift" && p.position === 1) ?? null,
    [photos],
  );

  const updateCouple = (patch: Partial<WeddingContent["couple"]>) => {
    onDraftChange({
      ...draftContent,
      couple: {
        ...draftContent.couple,
        ...patch,
      },
    });
  };

  const updateDressCode = (index: number, color: string) => {
    const next = [
      ...(draftContent.dressCode ?? ["#6B1E2B", "#B35A6B", "#F6B8C6"]),
    ];
    next[index] = color;
    onDraftChange({ ...draftContent, dressCode: next.slice(0, 3) });
  };

  const toggleSection = (key: string) => {
    const current = new Set(draftContent.hiddenSections ?? []);
    if (current.has(key)) current.delete(key);
    else current.add(key);
    onDraftChange({
      ...draftContent,
      hiddenSections: Array.from(current),
    });
  };

  const [draggingSection, setDraggingSection] = React.useState<string | null>(null);
  const [dragOrder, setDragOrderState] = React.useState<string[] | null>(null);
  const dragOrderRef = React.useRef<string[] | null>(null);
  const draftRef = React.useRef(draftContent);
  React.useEffect(() => {
    draftRef.current = draftContent;
  }, [draftContent]);

  const setDragOrder = React.useCallback((next: string[] | null) => {
    dragOrderRef.current = next;
    setDragOrderState(next);
  }, []);

  // Chỉ hiện những phần mà template này thực sự có, và đã tính cả gói + dùng thử 5 ngày
  const trialState = getWeddingTrialState(wedding);
  const effectivePlan = trialState.effectivePlan;
  const canUseTrialProFeatures = effectivePlan !== "free";
  const templateSections = getTemplateSections(draftTemplateId, effectivePlan);
  const allowedSections = templateSections.sections;
  const orderableSections = allowedSections.filter((key) => key !== "music");
  const sectionLabels = SECTION_LABELS;
  const defaultSectionOrder = orderableSections;
  const hiddenSet = new Set(draftContent.hiddenSections ?? []);
  const storedOrder = (draftContent.sectionOrder ?? []).filter(
    (key) => orderableSections.includes(key) && !hiddenSet.has(key),
  );
  const visibleOrder = [
    ...storedOrder,
    ...defaultSectionOrder.filter((key) => !storedOrder.includes(key)),
  ].filter((key) => !hiddenSet.has(key));

  /** Trong lúc kéo, hiển thị thứ tự tạm; nhả tay mới ghi vào draft. */
  const orderedSections = dragOrder ?? visibleOrder;

  const moveSectionOrder = (from: string, to: string): string[] | null => {
    const order = dragOrderRef.current ?? visibleOrder;
    const fromIndex = order.indexOf(from);
    const toIndex = order.indexOf(to);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return null;
    const next = [...order];
    next.splice(fromIndex, 1);
    next.splice(toIndex, 0, from);
    return next;
  };

  /**
   * Kéo thả bằng Pointer Events: HTML5 drag (draggable/onDragStart) không chạy
   * trên cảm ứng nên mobile không kéo được. Ở đây dùng pointermove + elementFromPoint
   * để chạy được cả chuột và tay. Thứ tự tạm giữ ở state local, nhả tay mới ghi
   * vào draft (tránh gọi onDraftChange liên tục khi đang rê).
   */
  const startSectionDrag =
    (key: string) => (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      setDraggingSection(key);
      setDragOrder(visibleOrder);
    };

  React.useEffect(() => {
    if (!draggingSection) return;

    const onMove = (event: PointerEvent) => {
      const element = document.elementFromPoint(event.clientX, event.clientY);
      const row =
        element instanceof Element
          ? element.closest<HTMLElement>("[data-section-row]")
          : null;
      const overKey = row?.dataset.sectionRow;
      if (!overKey || overKey === draggingSection) return;
      const next = moveSectionOrder(draggingSection, overKey);
      if (next) setDragOrder(next);
    };

    const finish = () => {
      const finalOrder = dragOrderRef.current;
      if (finalOrder) {
        onDraftChange({ ...draftRef.current, sectionOrder: finalOrder });
      }
      setDragOrder(null);
      setDraggingSection(null);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draggingSection, onDraftChange]);

  const timeline =
    draftContent.timeline && draftContent.timeline.length > 0
      ? draftContent.timeline
      : [{ time: "17:00", label: "Đón khách" }];

  const updateTimeline = (
    index: number,
    patch: { time?: string; label?: string },
  ) => {
    const next = timeline.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...patch } : item,
    );
    onDraftChange({ ...draftContent, timeline: next });
  };

  const addTimeline = () => {
    if (timeline.length >= 6) return;
    onDraftChange({
      ...draftContent,
      timeline: [...timeline, { time: "", label: "" }],
    });
  };

  const removeTimeline = (index: number) => {
    onDraftChange({
      ...draftContent,
      timeline: timeline.filter((_, itemIndex) => itemIndex !== index),
    });
  };

  const isFreePlan = wedding.plan === "free";

  const storyMilestones = draftContent.story ?? [];

  const updateStory = (
    index: number,
    patch: { year?: string; title?: string; content?: string; imageUrl?: string },
  ) => {
    const next = storyMilestones.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...patch } : item,
    );
    onDraftChange({ ...draftContent, story: next });
  };

  const addStory = () => {
    if (storyMilestones.length >= 8) return;
    onDraftChange({
      ...draftContent,
      story: [
        ...storyMilestones,
        { year: "", title: "", content: "", imageUrl: "" },
      ],
    });
  };

  const removeStory = (index: number) => {
    onDraftChange({
      ...draftContent,
      story: storyMilestones.filter((_, itemIndex) => itemIndex !== index),
    });
  };

  const handleStoryImageUpload = async (
    index: number,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingStoryIndex(index);
    try {
      const compressRes = await compressImage(file, "gallery");
      const res = await uploadStoryPhoto(
        wedding.id,
        compressRes.blob,
        compressRes.contentType === "image/webp" ? "story.webp" : "story.jpg",
      );
      updateStory(index, { imageUrl: res.url });
      showToast("Tải ảnh kỷ niệm thành công!", "success");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.assign("/auth/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "Không thể tải ảnh kỷ niệm.",
        "error",
      );
    } finally {
      setUploadingStoryIndex(null);
    }
  };

  const updateGift = (patch: Partial<WeddingContent["gift"]>) => {
    onDraftChange({
      ...draftContent,
      gift: {
        ...draftContent.gift,
        ...patch,
      },
    });
  };

  const showBrideGift =
    draftContent.gift.brideAccountEnabled === true ||
    Boolean(
      draftContent.gift.brideBankName ||
      draftContent.gift.brideAccountNumber ||
      draftContent.gift.brideAccountName,
    );

  const handleQrFileSelected = async (
    slot: Extract<PhotoSlot, "gift-groom" | "gift-bride">,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || wedding.plan === "free") return;

    setQrError(null);
    setQrBusySlot(slot);
    const targetPosition = slot === "gift-groom" ? 0 : 1;

    try {
      const compressRes = await compressImage(file, "gift");
      const uploaded = await uploadPhoto(
        wedding.id,
        compressRes.blob,
        "gift",
        slot,
        compressRes.contentType === "image/webp" ? "photo.webp" : "photo.jpg",
      );
      const nextPhotos = [
        ...photos.filter(
          (p) => !(p.kind === "gift" && p.position === targetPosition),
        ),
        uploaded.photo,
      ];
      onPhotosStateChange(nextPhotos, uploaded.content);
      const savedMsg = formatSavedSize(compressRes.originalBytes, compressRes.outputBytes);
      showToast(
        slot === "gift-groom"
          ? `Đã cập nhật ảnh QR nhà trai (${savedMsg})`
          : `Đã cập nhật ảnh QR nhà gái (${savedMsg})`,
        "success",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.assign("/auth/login");
        return;
      }
      setQrError(
        err instanceof Error ? err.message : "Không thể tải ảnh QR quà mừng.",
      );
    } finally {
      setQrBusySlot(null);
    }
  };

  const handleDeleteQrPhoto = async (
    slot: Extract<PhotoSlot, "gift-groom" | "gift-bride">,
    photo: WeddingPhoto,
  ) => {
    setQrError(null);
    setQrBusySlot(slot);
    try {
      const res = await deletePhoto(wedding.id, photo.id);
      const nextPhotos = photos.filter((p) => p.id !== photo.id);
      onPhotosStateChange(nextPhotos, res.content);
      showToast(
        slot === "gift-groom"
          ? "Đã xóa ảnh QR nhà trai"
          : "Đã xóa ảnh QR nhà gái",
        "success",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.assign("/auth/login");
        return;
      }
      setQrError(
        err instanceof Error ? err.message : "Không thể xóa ảnh QR quà mừng.",
      );
    } finally {
      setQrBusySlot(null);
    }
  };

  const handlePickerSelect = (tpl: PickerTemplate) => {
    onTemplateChange(tpl.id);
    setTemplatePickerOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const current = wedding.content.couple;
    const next = draftContent.couple;
    const namesChanged =
      current.groomName !== next.groomName ||
      current.brideName !== next.brideName ||
      current.groomFullName !== next.groomFullName ||
      current.brideFullName !== next.brideFullName;
    if (namesChanged) {
      setNameConfirmOpen(true);
      return;
    }
    await onSave();
  };

  const handleConfirmDeleteWedding = async () => {
    setDeleting(true);
    try {
      await deleteWedding(wedding.id);
      showToast("Đã xóa thiệp cưới", "success");
      setDeleteOpen(false);
      onDeleted();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setDeleteOpen(false);
        window.location.assign("/auth/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "Không thể xóa thiệp cưới.",
        "error",
      );
    } finally {
      setDeleting(false);
    }
  };

  const dateValue = toDatetimeLocalVn(draftContent.date);
  const [internalSubTab, setInternalSubTab] = React.useState<
    "basic" | "layout" | "gift" | "music"
  >("basic");
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const setActiveSubTab = onSubTabChange ?? setInternalSubTab;

  const datePreview = formatWeddingDateParts(draftContent.date);

  const hasBasicError = Object.keys(fieldErrors).some(
    (k) => k.startsWith("couple.") || k === "date" || k === "quote",
  );
  const hasGiftError = Object.keys(fieldErrors).some((k) => k.startsWith("gift."));

  const subTabs: Array<{
    id: "basic" | "layout" | "gift" | "music";
    label: string;
    hasError?: boolean;
  }> = [
      { id: "basic", label: "Cơ bản", hasError: hasBasicError },
      { id: "layout", label: "Bố cục & Nội dung" },
      { id: "gift", label: "Quà mừng", hasError: hasGiftError },
      { id: "music", label: "Nhạc nền & Cài đặt" },
    ];

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-fg">
              Thông tin cưới &amp; mẫu thiệp
            </h2>
            <p className="text-xs text-fg-muted sm:text-sm">
              Mọi thay đổi hiển thị ngay trên khung xem trước trước khi bạn nhấn lưu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isDirty && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResetDraft}
                disabled={saving}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hoàn tác</span>
              </Button>
            )}
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Lưu thay đổi</span>
            </Button>
          </div>
        </div>

        {/* Unified white surface on Desktop (>= 1024px): Underline sub-tabs flush at top + clean flat form sections */}
        <div className="space-y-6 lg:space-y-0 lg:rounded-2xl lg:border lg:border-[#E8E2D7] lg:bg-white lg:overflow-hidden">
          <div
            role="tablist"
            aria-label="Nhóm thông tin cưới"
            className="flex flex-nowrap gap-1 overflow-x-auto rounded-xl bg-[#F3EFE8] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:gap-7 lg:rounded-none lg:border-0 lg:border-b lg:border-[#E8E2D7] lg:bg-white lg:px-6 lg:py-0"
          >
            {subTabs.map((tab) => {
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={cn(
                    "inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                    "lg:min-h-0 lg:flex-initial lg:rounded-none lg:border-b-2 lg:px-0.5 lg:py-3.5 lg:text-sm lg:shadow-none",
                    active
                      ? "bg-white font-semibold text-[#7A2021] shadow-2xs lg:border-[#7A2021] lg:bg-transparent lg:text-[#7A2021]"
                      : "text-[#5C5752] hover:text-[#1F1D1A] lg:border-transparent lg:text-[#6B655E] lg:hover:bg-transparent lg:hover:text-[#1F1D1A]",
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.hasError && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-danger-fg"
                      aria-label="Có lỗi cần sửa"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-6 lg:p-6">
            {saveError && (
              <div
                role="alert"
                className="rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-fg"
              >
                {saveError}
              </div>
            )}

            {activeSubTab === "basic" && (
              <div className="space-y-6">
                {/* Chọn mẫu thiệp */}
                <Card className="space-y-4 p-4 sm:p-6 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 font-sans text-base font-semibold text-fg">
                        <LayoutTemplate className="h-4 w-4 text-accent-text" aria-hidden="true" />
                        <span>Mẫu giao diện thiệp</span>
                      </h3>
                      <p className="mt-0.5 text-xs text-fg-muted">
                        Thiệp hiện đang ở gói{" "}
                        <strong className="text-accent-text">{getPlanLabel(wedding.plan)}</strong>.
                      </p>
                    </div>
                    {wedding.plan === "free" && (
                      <Link
                        href="/#bang-gia"
                        className="text-xs font-medium text-accent-text underline underline-offset-4 hover:text-accent-hover"
                      >
                        Xem bảng giá nâng cấp
                      </Link>
                    )}
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setTemplatePickerOpen((prev) => !prev)}
                      aria-expanded={templatePickerOpen}
                      aria-controls="dashboard-template-picker"
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-bg px-3.5 py-3 text-left transition-colors hover:border-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-fg">
                          {selectedName ?? "Chọn mẫu thiệp"}
                        </span>
                        <span className="block truncate text-xs text-fg-muted">
                          {selectedSubtitle ?? "Bấm để chọn mẫu"}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-fg-muted">
                          {selectedPlan ? getPlanLabel(selectedPlan) : ""}
                        </span>
                        <ChevronDown
                          className={cn("h-4 w-4 text-fg-muted transition-transform", templatePickerOpen && "rotate-180")}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    {templatePickerOpen && (
                      <div id="dashboard-template-picker" className="rounded-xl border border-border bg-surface p-2.5 shadow-sm">
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-fg-muted" aria-hidden="true" />
                          <input
                            value={templateQuery}
                            onChange={(event) => setTemplateQuery(event.target.value)}
                            placeholder="Tìm mẫu thiệp…"
                            aria-label="Tìm mẫu thiệp"
                            className="h-10 w-full rounded-lg border border-border bg-bg pr-3 pl-8 text-base text-fg outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-focus-ring lg:h-9 lg:text-xs"
                          />
                        </div>

                        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          {TEMPLATE_THEME_FILTERS.map((theme) => (
                            <button
                              key={theme}
                              type="button"
                              onClick={() => setTemplateTheme(theme)}
                              aria-pressed={templateTheme === theme}
                              className={cn(
                                "shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                                templateTheme === theme
                                  ? "border-accent bg-accent-soft text-accent-text"
                                  : "border-border bg-bg text-fg-muted hover:bg-surface-alt",
                              )}
                            >
                              {theme}
                            </button>
                          ))}
                        </div>

                        <ul className="mt-2 max-h-[276px] divide-y divide-border overflow-y-auto rounded-lg border border-border">
                          {filteredTemplates.map((tpl) => {
                            const isSelected = draftTemplateId === tpl.id;
                            const effectivePlan = getWeddingTrialState(wedding).effectivePlan;
                            const allowed =
                              !tpl.isPlaceholder &&
                              (isTemplateAllowedForPlan(effectivePlan, tpl.plan) ||
                                tpl.id === wedding.templateId);
                            return (
                              <li key={tpl.id}>
                                <button
                                  type="button"
                                  disabled={tpl.isPlaceholder}
                                  onClick={() => {
                                    if (!allowed) {
                                      if (!tpl.isPlaceholder && onOpenUpgrade) {
                                        onOpenUpgrade(tpl.plan === "vip" ? "vip" : "pro");
                                      }
                                      return;
                                    }
                                    handlePickerSelect(tpl);
                                  }}
                                  className={cn(
                                    "flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors",
                                    isSelected ? "bg-accent-soft" : "bg-bg hover:bg-surface-alt",
                                    tpl.isPlaceholder && "cursor-not-allowed opacity-60",
                                  )}
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    {tpl.thumbnail ? (
                                      <img
                                        src={tpl.thumbnail}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        className="h-11 w-8 shrink-0 rounded-md border border-border object-cover object-top"
                                      />
                                    ) : (
                                      <span className="flex h-11 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-fg-muted">
                                        <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
                                      </span>
                                    )}
                                    <span className="min-w-0">
                                      <span className="block truncate font-semibold text-fg">{tpl.name}</span>
                                      <span className="block truncate text-[11px] text-fg-muted">{tpl.subtitle}</span>
                                    </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1.5">
                                    <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-fg-muted">
                                      {tpl.isPlaceholder
                                        ? "Sắp có"
                                        : allowed
                                          ? getPlanLabel(tpl.plan)
                                          : `Gói ${getPlanLabel(tpl.plan)}`}
                                    </span>
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                          {filteredTemplates.length === 0 && (
                            <li className="px-3 py-6 text-center text-xs text-fg-muted">Không tìm thấy mẫu phù hợp.</li>
                          )}
                        </ul>

                        <p className="mt-2 text-[11px] text-fg-muted">
                          Hiển thị {Math.min(filteredTemplates.length, 6)} trong {filteredTemplates.length} mẫu · cuộn để xem thêm
                        </p>
                      </div>
                    )}
                  </div>
                  {fieldErrors.templateId && (
                    <p role="alert" className="text-xs text-danger-fg">
                      {fieldErrors.templateId}
                    </p>
                  )}
                </Card>

                {/* Cô dâu & Chú rể */}
                <div className="space-y-5 rounded-2xl border border-[#E8E2D7] bg-white p-4 sm:grid sm:grid-cols-2 sm:gap-5 sm:space-y-0 sm:p-5 lg:gap-6 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6">
                  <Card className="space-y-4 rounded-none border-0 bg-transparent p-0 shadow-none">
                    <h3 className="font-sans text-sm font-semibold text-[#7A2021] lg:text-base lg:text-accent-text">
                      Chú rể &amp; Nhà trai
                    </h3>
                    <Input
                      label="Danh xưng chú rể"
                      value={draftContent.couple.groomTitle ?? ""}
                      onChange={(e) => updateCouple({ groomTitle: e.target.value })}
                      maxLength={40}
                      placeholder="Ví dụ: Trưởng nam"
                      hint="Hiển thị trước tên trong phần gia đình."
                    />
                    {(templateSections.saintNameSupported || Boolean(draftContent.couple.groomSaintName?.trim())) && (
                      <Input
                        label="Tên Thánh chú rể (tùy chọn)"
                        value={draftContent.couple.groomSaintName ?? ""}
                        onChange={(e) => updateCouple({ groomSaintName: e.target.value })}
                        maxLength={40}
                        placeholder="Ví dụ: Giuse, Phêrô, Gioan..."
                        hint="Hiển thị in nghiêng màu nhấn trước tên chú rể trên mẫu Công Giáo."
                      />
                    )}
                    <Input
                      label="Tên ngắn gọn"
                      value={draftContent.couple.groomName}
                      onChange={(e) => updateCouple({ groomName: e.target.value })}
                      maxLength={NAME_MAX_LENGTH}
                      placeholder="Ví dụ: Long"
                      hint="Tên hiển thị trên bìa thiệp và phần tên ngắn."
                      error={fieldErrors["couple.groomName"]}
                    />
                    <Input
                      label="Họ và tên đầy đủ"
                      value={draftContent.couple.groomFullName}
                      onChange={(e) => updateCouple({ groomFullName: e.target.value })}
                      maxLength={NAME_MAX_LENGTH}
                      placeholder="Ví dụ: Nguyễn Hoàng Minh"
                      error={fieldErrors["couple.groomFullName"]}
                    />
                    <Input
                      label="Phụ huynh nhà trai"
                      value={draftContent.couple.groomParents}
                      onChange={(e) => updateCouple({ groomParents: e.target.value })}
                      maxLength={NAME_MAX_LENGTH}
                      placeholder="Ông Nguyễn Văn B & Bà Lê Thị C"
                      hint="Ngăn cách tên hai phụ huynh bằng dấu &"
                      error={fieldErrors["couple.groomParents"]}
                    />
                  </Card>

                  <Card className="space-y-4 rounded-none border-0 border-t border-[#EFECE6] bg-transparent p-0 pt-5 shadow-none sm:border-t-0 sm:pt-0">
                    <h3 className="font-sans text-sm font-semibold text-[#7A2021] lg:text-base lg:text-accent-text">
                      Cô dâu &amp; Nhà gái
                    </h3>
                    <Input
                      label="Danh xưng cô dâu"
                      value={draftContent.couple.brideTitle ?? ""}
                      onChange={(e) => updateCouple({ brideTitle: e.target.value })}
                      maxLength={40}
                      placeholder="Ví dụ: Ái nữ"
                      hint="Hiển thị trước tên trong phần gia đình."
                    />
                    {(templateSections.saintNameSupported || Boolean(draftContent.couple.brideSaintName?.trim())) && (
                      <Input
                        label="Tên Thánh cô dâu (tùy chọn)"
                        value={draftContent.couple.brideSaintName ?? ""}
                        onChange={(e) => updateCouple({ brideSaintName: e.target.value })}
                        maxLength={40}
                        placeholder="Ví dụ: Maria, Têrêsa, Anna..."
                        hint="Hiển thị in nghiêng màu nhấn trước tên cô dâu trên mẫu Công Giáo."
                      />
                    )}
                    <Input
                      label="Tên ngắn gọn"
                      value={draftContent.couple.brideName}
                      onChange={(e) => updateCouple({ brideName: e.target.value })}
                      maxLength={NAME_MAX_LENGTH}
                      placeholder="Ví dụ: Ngọc"
                      hint="Tên hiển thị trên bìa thiệp và phần tên ngắn."
                      error={fieldErrors["couple.brideName"]}
                    />
                    <Input
                      label="Họ và tên đầy đủ"
                      value={draftContent.couple.brideFullName}
                      onChange={(e) => updateCouple({ brideFullName: e.target.value })}
                      maxLength={NAME_MAX_LENGTH}
                      placeholder="Ví dụ: Trần Ngọc Lan"
                      error={fieldErrors["couple.brideFullName"]}
                    />
                    <Input
                      label="Phụ huynh nhà gái"
                      value={draftContent.couple.brideParents}
                      onChange={(e) => updateCouple({ brideParents: e.target.value })}
                      maxLength={NAME_MAX_LENGTH}
                      placeholder="Ông Trần Văn D & Bà Phạm Thị E"
                      hint="Ngăn cách tên hai phụ huynh bằng dấu &"
                      error={fieldErrors["couple.brideParents"]}
                    />
                  </Card>
                </div>

                {/* Ngày cưới chính & Lời dẫn */}
                <Card className="space-y-4 p-4 sm:p-6 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6 lg:shadow-none">
                  <h3 className="font-sans text-base font-semibold text-fg">
                    Thời gian cưới &amp; lời dẫn
                  </h3>
                  <Input
                    type="datetime-local"
                    label="Ngày giờ cưới chính *"
                    value={dateValue}
                    onChange={(e) => {
                      const nextIso = toIsoPlus07(e.target.value);
                      onDraftChange({
                        ...draftContent,
                        date: nextIso || e.target.value,
                      });
                    }}
                    hint={
                      datePreview.day !== "--"
                        ? `Hiển thị trên thiệp: ${datePreview.time}, ${datePreview.weekday} · ${datePreview.dotDate}`
                        : "Chọn ngày và giờ cử hành hôn lễ chính."
                    }
                    error={fieldErrors.date}
                  />

                  <div>
                    <Textarea
                      label="Lời dẫn ngắn / câu trích dẫn"
                      rows={3}
                      maxLength={QUOTE_MAX_LENGTH}
                      value={draftContent.quote}
                      onChange={(e) =>
                        onDraftChange({ ...draftContent, quote: e.target.value })
                      }
                      placeholder="Ví dụ: Trăm năm tình viên mãn, bạc đầu nghĩa phu thê..."
                      error={fieldErrors.quote}
                    />
                    <div className="mt-1 flex justify-end">
                      <span className="text-xs text-fg-muted tabular-nums">
                        {draftContent.quote.length}/{QUOTE_MAX_LENGTH} ký tự
                      </span>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-alt p-3">
                    <input
                      type="checkbox"
                      checked={draftContent.shareGuestName === true}
                      onChange={(e) =>
                        onDraftChange({
                          ...draftContent,
                          shareGuestName: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
                    />
                    <span className="text-xs leading-relaxed text-text">
                      <span className="block text-sm font-semibold">
                        In tên khách trên ảnh chia sẻ Zalo/Facebook
                      </span>
                      Bật để ảnh xem trước khi dán link hiện “Trân trọng kính mời: Tên
                      khách”. Tắt để ẩn tên khách khỏi ảnh chia sẻ.
                    </span>
                  </label>

                  {draftContent.shareGuestName === true && (
                    <div className="mt-2">
                      <img
                        src={`/api/og/invite?couple=${encodeURIComponent(
                          `${draftContent.couple.groomName} & ${draftContent.couple.brideName}`,
                        )}&guest=${encodeURIComponent("Bạn Thanh Mai")}&date=${encodeURIComponent(
                          draftContent.date.slice(0, 10).split("-").reverse().join("."),
                        )}&style=olive`}
                        alt="Xem trước ảnh chia sẻ Zalo/Facebook với tên khách mời"
                        width={1200}
                        height={630}
                        loading="lazy"
                        className="w-full rounded-xl border border-border"
                      />
                      <p className="mt-1.5 text-[11px] text-fg-muted">
                        Ảnh minh hoạ với khách mẫu “Bạn Thanh Mai”. Ảnh thật của từng
                        khách sẽ in đúng tên của họ khi bạn dán link vào Zalo/Facebook.
                      </p>
                    </div>
                  )}
                </Card>
              </div>
            )}

            {activeSubTab === "layout" && (
              <div className="space-y-6">
                <Card className="space-y-4 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
                  <div>
                    <h3 className="font-sans text-base font-semibold text-fg">
                      Dress code &amp; hiện/ẩn từng phần
                    </h3>
                    <p className="mt-0.5 text-xs text-fg-muted">
                      Chọn 3 màu dress code và bật/tắt các phần xuất hiện trong thiệp.
                    </p>
                  </div>

                  {templateSections.dressCodeEditor && (
                    <div className="space-y-3">
                      {templateSections.hideDressCodeSupported && (
                        <div className="rounded-xl border border-border bg-bg p-3">
                          <label className="flex items-center justify-between gap-3 text-xs font-medium text-fg">
                            <span>Hiện gợi ý màu trang phục (Dress code)</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={!draftContent.hideDressCode}
                              aria-label={
                                draftContent.hideDressCode
                                  ? "Hiện gợi ý màu trang phục"
                                  : "Ẩn gợi ý màu trang phục"
                              }
                              onClick={() =>
                                onDraftChange({
                                  ...draftContent,
                                  hideDressCode: !draftContent.hideDressCode,
                                })
                              }
                              className={cn(
                                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                                draftContent.hideDressCode ? "bg-border" : "bg-accent",
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                                  draftContent.hideDressCode ? "translate-x-0.5" : "translate-x-4",
                                )}
                              />
                            </button>
                          </label>
                          <p className="mt-1 text-[11px] text-fg-muted">
                            {draftContent.hideDressCode
                              ? "Đang tắt dress code — thiệp chỉ hiển thị phần Lịch trình."
                              : "Tắt công tắc này nếu chỉ muốn giữ lại phần Lịch trình."}
                          </p>
                        </div>
                      )}
                      <div
                        className={cn(
                          templateSections.hideDressCodeSupported &&
                            draftContent.hideDressCode &&
                            "pointer-events-none opacity-45",
                        )}
                      >
                        <p className="text-xs font-medium text-fg">3 màu dress code</p>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {["Màu chính", "Màu phụ 1", "Màu phụ 2"].map((label, index) => {
                            const hex =
                              draftContent.dressCode?.[index] ??
                              ["#6B1E2B", "#B35A6B", "#F6B8C6"][index];
                            return (
                              <label key={label} className="block text-[10px] text-fg-muted">
                                <span className="flex items-center justify-between">
                                  <span>{label}</span>
                                  <span className="font-mono uppercase">{hex}</span>
                                </span>
                                <input
                                  type="color"
                                  value={hex}
                                  disabled={
                                    Boolean(templateSections.hideDressCodeSupported) &&
                                    Boolean(draftContent.hideDressCode)
                                  }
                                  onChange={(event) => updateDressCode(index, event.target.value)}
                                  className="mt-1 h-10 w-full rounded-lg border border-border bg-bg px-1"
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {allowedSections.length > 0 && (
                    <div>
                      <p className="text-base font-semibold text-fg sm:text-sm">
                        Bố cục các phần trên thiệp (Bật / Tắt &amp; Kéo thả thứ tự)
                      </p>
                      <p className="mt-0.5 text-sm text-fg-muted sm:text-xs">
                        {templateSections.reorderable
                          ? "Bật/tắt công tắc để ẩn hiện; kéo thả hoặc bấm ↑ ↓ để đổi thứ tự các phần đang hiện."
                          : "Bật/tắt công tắc để ẩn hoặc hiện từng phần trên thiệp khách."}
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {/* 1. Các phần đang bật (theo đúng thứ tự hiển thị, hỗ trợ kéo thả / lên xuống ngay trên 1 hàng) */}
                        {orderedSections.map((key, idx) => (
                          <div
                            key={key}
                            data-section-row={key}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-xl border bg-bg px-3 py-3 text-base text-fg transition-colors sm:py-2.5 sm:text-sm",
                              draggingSection === key
                                ? "border-accent bg-accent-soft/60 shadow-sm"
                                : "border-border",
                            )}
                          >
                            <span className="flex min-w-0 flex-1 items-center gap-2 font-medium">
                              <span className="truncate">{sectionLabels[key]}</span>
                              {key === "dresscode" &&
                                templateSections.hideDressCodeSupported &&
                                draftContent.hideDressCode && (
                                  <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-fg-muted border border-border">
                                    Chỉ lịch trình
                                  </span>
                                )}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {templateSections.reorderable && orderedSections.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => {
                                      const next = [...orderedSections];
                                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                      onDraftChange({ ...draftContent, sectionOrder: next });
                                    }}
                                    aria-label={`Đưa lên: ${sectionLabels[key]}`}
                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface text-fg-muted transition-colors hover:border-accent hover:text-accent-text disabled:cursor-not-allowed disabled:opacity-35"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === orderedSections.length - 1}
                                    onClick={() => {
                                      const next = [...orderedSections];
                                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                      onDraftChange({ ...draftContent, sectionOrder: next });
                                    }}
                                    aria-label={`Đưa xuống: ${sectionLabels[key]}`}
                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface text-fg-muted transition-colors hover:border-accent hover:text-accent-text disabled:cursor-not-allowed disabled:opacity-35"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onPointerDown={startSectionDrag(key)}
                                    aria-label={`Kéo để đổi thứ tự: ${sectionLabels[key]}`}
                                    title="Kéo để đổi thứ tự"
                                    className="flex h-8 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md border border-border bg-surface text-fg-muted transition-colors hover:border-accent hover:text-accent-text active:cursor-grabbing active:border-accent"
                                  >
                                    <GripVertical className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                </>
                              )}
                              <button
                                type="button"
                                role="switch"
                                aria-checked={true}
                                aria-label={`Ẩn phần ${sectionLabels[key]}`}
                                onClick={() => toggleSection(key)}
                                className="relative ml-1 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-accent transition-colors"
                              >
                                <span className="inline-block h-4.5 w-4.5 translate-x-5.5 transform rounded-full bg-white shadow transition-transform" />
                              </button>
                            </div>
                          </div>
                        ))}

                        {/* 2. Nhạc nền (không kéo thả thứ tự) */}
                        {allowedSections.includes("music") && (() => {
                          const hidden = hiddenSet.has("music");
                          return (
                            <div
                              className={cn(
                                "flex items-center justify-between gap-2 rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-fg",
                                hidden && "opacity-65",
                              )}
                            >
                              <span className="min-w-0 flex-1 truncate font-medium">
                                {SECTION_LABELS.music}
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={!hidden}
                                aria-label={hidden ? "Hiện Nhạc nền" : "Ẩn Nhạc nền"}
                                onClick={() => toggleSection("music")}
                                className={cn(
                                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                                  hidden ? "bg-border" : "bg-accent",
                                )}
                              >
                                <span
                                  className={cn(
                                    "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform",
                                    hidden ? "translate-x-1" : "translate-x-5.5",
                                  )}
                                />
                              </button>
                            </div>
                          );
                        })()}

                        {/* 3. Các phần đang ẩn (bật lại 1 chạm) */}
                        {orderableSections
                          .filter((key) => hiddenSet.has(key))
                          .map((key) => (
                            <div
                              key={key}
                              className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-bg/60 px-3 py-2.5 text-sm text-fg-muted opacity-75"
                            >
                              <span className="min-w-0 flex-1 truncate">{sectionLabels[key]}</span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={false}
                                aria-label={`Hiện phần ${sectionLabels[key]}`}
                                onClick={() => toggleSection(key)}
                                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-border transition-colors"
                              >
                                <span className="inline-block h-4.5 w-4.5 translate-x-1 transform rounded-full bg-white shadow transition-transform" />
                              </button>
                            </div>
                          ))}

                        {/* 4. Mục Chuyện chúng mình khóa khi hết dùng thử / gói Free (nếu mẫu hỗ trợ) */}
                        {templateSections.storySupported &&
                          !canUseTrialProFeatures &&
                          !allowedSections.includes("story") && (
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-bg/50 px-3 py-3 text-base text-fg opacity-75 sm:py-2.5 sm:text-sm">
                              <div className="flex items-center gap-2">
                                <span>{SECTION_LABELS.story}</span>
                                <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                  Standard
                                </span>
                              </div>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={false}
                                disabled
                                className="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed items-center rounded-full bg-border opacity-60"
                                title="Tính năng dành cho gói Standard & Pro"
                              >
                                <span className="inline-block h-4.5 w-4.5 translate-x-1 transform rounded-full bg-white shadow" />
                              </button>
                            </div>
                          )}
                      </div>

                      {/* Hiển thị lời chúc trên thiệp */}
                      {allowedSections.includes("rsvp") && (
                        <div className="mt-3 rounded-xl border border-border bg-bg px-3.5 py-3">
                          <label
                            className={cn(
                              "flex items-center justify-between gap-3 text-sm text-fg",
                              hiddenSet.has("rsvp") && "cursor-not-allowed opacity-60",
                            )}
                          >
                            <span className="min-w-0">
                              <span className="block font-medium">Hiển thị lời chúc trên thiệp</span>
                              <span className="mt-0.5 block text-xs text-fg-muted">
                                {hiddenSet.has("rsvp")
                                  ? "Đang tắt “Xác nhận & lời chúc” nên mục này cũng tắt."
                                  : "Dải lời chúc chạy ngang trong khung lời chúc; duyệt từng lời ở tab Lời chúc."}
                              </span>
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={
                                draftContent.showWishesOnCard === true && !hiddenSet.has("rsvp")
                              }
                              aria-label="Hiển thị lời chúc trên thiệp"
                              disabled={hiddenSet.has("rsvp")}
                              onClick={() =>
                                onDraftChange({
                                  ...draftContent,
                                  showWishesOnCard: !draftContent.showWishesOnCard,
                                })
                              }
                              className={cn(
                                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                                draftContent.showWishesOnCard && !hiddenSet.has("rsvp")
                                  ? "bg-accent"
                                  : "bg-border",
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform",
                                  draftContent.showWishesOnCard && !hiddenSet.has("rsvp")
                                    ? "translate-x-5.5"
                                    : "translate-x-1",
                                )}
                              />
                            </button>
                          </label>

                          {/* Kiểu hiển thị: ô cuối thiệp / nổi trên mặt thiệp */}
                          {draftContent.showWishesOnCard && !hiddenSet.has("rsvp") && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                              <span className="text-xs text-fg-muted">Kiểu hiển thị:</span>
                              <div className="flex rounded-full border border-border p-0.5">
                                {(
                                  [
                                    ["box", "Cuối thiệp"],
                                    ["overlay", "Nổi trên mặt thiệp"],
                                  ] as const
                                ).map(([value, label]) => (
                                  <button
                                    key={value}
                                    type="button"
                                    onClick={() =>
                                      onDraftChange({ ...draftContent, wishDisplayStyle: value })
                                    }
                                    aria-pressed={(draftContent.wishDisplayStyle ?? "box") === value}
                                    className={cn(
                                      "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                                      (draftContent.wishDisplayStyle ?? "box") === value
                                        ? "bg-accent text-white"
                                        : "text-fg-muted hover:text-fg",
                                    )}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {(templateSections.couplePhotos || templateSections.hostFirst) && (
                    <div className="space-y-2 rounded-xl border border-border bg-bg p-3">
                      {templateSections.couplePhotos && (
                        <>
                          <label className="flex items-center justify-between gap-3 text-xs font-medium text-fg">
                            <span>Hiện ảnh cô dâu &amp; chú rể trong phần gia đình</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={!draftContent.hideCouplePhotos}
                              onClick={() =>
                                onDraftChange({
                                  ...draftContent,
                                  hideCouplePhotos: !draftContent.hideCouplePhotos,
                                })
                              }
                              className={cn(
                                "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                                draftContent.hideCouplePhotos ? "bg-border" : "bg-accent",
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                                  draftContent.hideCouplePhotos ? "translate-x-0.5" : "translate-x-4",
                                )}
                              />
                            </button>
                          </label>
                          <p className="text-[10px] text-fg-muted">
                            Tắt ảnh: chỉ hiện tên cô dâu/chú rể, một trên một dưới.
                          </p>
                        </>
                      )}

                      {templateSections.hostFirst && (
                        <div>
                          <p className="text-xs font-medium text-fg">Nhà xuất hiện trước</p>
                          <p className="mt-0.5 text-[10px] text-fg-muted">
                            Dùng để chọn nhà trai/gái sẽ xuất hiện ở bên trái hay bên trên thiệp.
                          </p>
                          <div className="mt-2 flex gap-3">
                            {[
                              ["groom", "Nhà trai"],
                              ["bride", "Nhà gái"],
                            ].map(([value, label]) => (
                              <label key={value} className="flex items-center gap-1.5 text-xs text-fg">
                                <input
                                  type="radio"
                                  name="hostFirst"
                                  value={value}
                                  checked={(draftContent.hostFirst ?? "groom") === value}
                                  onChange={() =>
                                    onDraftChange({
                                      ...draftContent,
                                      hostFirst: value as "groom" | "bride",
                                    })
                                  }
                                />
                                {label}
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>

                {/* Lịch trình ngày cưới */}
                {templateSections.timelineEditor && (
                  <Card className="space-y-4 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6 lg:shadow-none">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-sans text-base font-semibold text-fg">
                          Lịch trình ngày cưới
                        </h3>
                        <p className="mt-0.5 text-xs text-fg-muted">
                          Tối đa 6 mốc. Mặc định có sẵn một mốc, có thể sửa giờ và nội dung.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addTimeline}
                        disabled={timeline.length >= 6}
                      >
                        + Thêm lịch trình
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {timeline.map((item, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-[92px_1fr_auto] items-center gap-2 rounded-xl border border-border bg-bg p-2"
                        >
                          <input
                            type="time"
                            value={item.time}
                            onChange={(event) =>
                              updateTimeline(index, { time: event.target.value })
                            }
                            className="h-10 rounded-lg border border-border bg-surface px-2 text-base text-fg lg:h-9 lg:text-xs"
                            aria-label={`Giờ mốc ${index + 1}`}
                          />
                          <Input
                            value={item.label}
                            onChange={(event) =>
                              updateTimeline(index, { label: event.target.value })
                            }
                            maxLength={110}
                            placeholder="Ví dụ: Đón khách"
                            aria-label={`Nội dung mốc ${index + 1}`}
                          />
                          <button
                            type="button"
                            onClick={() => removeTimeline(index)}
                            disabled={timeline.length <= 1}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-fg-muted disabled:opacity-40"
                            aria-label={`Xóa mốc ${index + 1}`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Chuyện chúng mình (Love Story) - mở trong 5 ngày dùng thử; hết hạn tạm khóa xám không xóa */}
                {templateSections.storySupported && (
                  <Card className="space-y-4 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6 lg:shadow-none">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-fg sm:text-sm">
                            Chuyện chúng mình (Love Story)
                          </h3>
                          {!canUseTrialProFeatures ? (
                            <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300 sm:text-[10px]">
                              Gói Standard
                            </span>
                          ) : trialState.isTrial ? (
                            <span className="rounded bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text sm:text-[10px]">
                              Mở trong dùng thử
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 sm:text-[10px]">
                              Đã mở khóa
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm text-fg-muted sm:text-xs">
                          Kể lại hành trình tình yêu và các mốc kỷ niệm đáng nhớ của hai bạn.
                        </p>
                      </div>
                      {canUseTrialProFeatures && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addStory}
                          disabled={storyMilestones.length >= 8}
                        >
                          + Thêm kỷ niệm
                        </Button>
                      )}
                    </div>

                    {!canUseTrialProFeatures && (
                      <div className="rounded-xl border border-dashed border-border bg-bg/60 p-4 text-center">
                        <Lock className="mx-auto h-6 w-6 text-fg-muted/60" aria-hidden="true" />
                        <p className="mt-2 text-sm font-medium text-fg">
                          {storyMilestones.length > 0
                            ? "Chuyện chúng mình đang tạm khóa vì đã hết bản dùng thử (toàn bộ mốc kỷ niệm vẫn được giữ nguyên)."
                            : "Tính năng Chuyện chúng mình dành cho bản dùng thử 5 ngày và gói Standard / Pro."}
                        </p>
                        {onOpenUpgrade && (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            className="mt-3"
                            onClick={() => onOpenUpgrade("pro")}
                          >
                            Nâng cấp lên Standard ngay
                          </Button>
                        )}
                      </div>
                    )}

                    {storyMilestones.length === 0 ? (
                      canUseTrialProFeatures ? (
                        <div className="rounded-xl border border-dashed border-border bg-bg/50 p-4 text-center">
                          <p className="text-sm text-fg-muted sm:text-xs">
                            Chưa có mốc kỷ niệm nào. Bấm &quot;+ Thêm kỷ niệm&quot; để tạo câu chuyện riêng hoặc thiệp sẽ hiển thị mốc mẫu mặc định.
                          </p>
                        </div>
                      ) : null
                    ) : (
                      <div
                        className={cn(
                          "space-y-3",
                          !canUseTrialProFeatures && "pointer-events-none opacity-60 grayscale select-none",
                        )}
                        aria-disabled={!canUseTrialProFeatures}
                      >
                        {storyMilestones.map((item, index) => (
                          <div
                            key={index}
                            className="space-y-2 rounded-xl border border-border bg-bg p-3"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item.year ?? ""}
                                onChange={(event) =>
                                  updateStory(index, { year: event.target.value })
                                }
                                placeholder="Năm / Mốc (vd: 2020)"
                                maxLength={30}
                                className="h-10 w-32 rounded-lg border border-border bg-surface px-2 text-base text-fg font-medium lg:h-8 lg:text-xs"
                                aria-label={`Mốc thời gian ${index + 1}`}
                              />
                              <Input
                                value={item.title}
                                onChange={(event) =>
                                  updateStory(index, { title: event.target.value })
                                }
                                maxLength={120}
                                placeholder="Tiêu đề (vd: Lần đầu gặp gỡ)"
                                className="h-10 flex-1 text-base lg:h-8 lg:text-xs"
                                aria-label={`Tiêu đề kỷ niệm ${index + 1}`}
                              />
                              <button
                                type="button"
                                onClick={() => removeStory(index)}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-fg-muted hover:text-fg hover:bg-surface transition-colors"
                                aria-label={`Xóa mốc ${index + 1}`}
                              >
                                ×
                              </button>
                            </div>
                            <Textarea
                              value={item.content}
                              onChange={(event) =>
                                updateStory(index, { content: event.target.value })
                              }
                              maxLength={1000}
                              placeholder="Nội dung kỷ niệm... (Một buổi chiều thu dịu dàng ở góc quán quen...)"
                              rows={2}
                              className="text-base lg:text-xs"
                              aria-label={`Nội dung kỷ niệm ${index + 1}`}
                            />
                            {/* Khu vực ảnh kỷ niệm: Tải ảnh trực tiếp từ máy */}
                            <div className="pt-0.5">
                              {item.imageUrl ? (
                                <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-2">
                                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-bg">
                                    <img
                                      src={item.imageUrl}
                                      alt={item.title || "Ảnh kỷ niệm"}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium text-fg">Ảnh kỷ niệm</p>
                                    <p className="text-[10px] text-fg-muted truncate">
                                      {item.imageUrl}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-border bg-bg px-2.5 py-1 text-xs text-fg hover:border-accent hover:text-accent-text transition-colors">
                                      <span>Đổi ảnh</span>
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => handleStoryImageUpload(index, e)}
                                        disabled={uploadingStoryIndex === index}
                                        className="sr-only"
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => updateStory(index, { imageUrl: "" })}
                                      className="inline-flex items-center justify-center rounded-lg border border-border bg-bg p-1.5 text-fg-muted hover:text-danger-fg hover:border-danger-border transition-colors"
                                      title="Xóa ảnh (chỉ hiển thị chữ)"
                                      aria-label="Xóa ảnh kỷ niệm"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-dashed border-border bg-surface px-3 py-1.5 text-xs text-fg-muted hover:border-accent hover:text-accent-text transition-colors">
                                    {uploadingStoryIndex === index ? (
                                      <>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        <span>Đang tải ảnh...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Upload className="h-3.5 w-3.5" />
                                        <span>Tải ảnh kỷ niệm (không bắt buộc)</span>
                                      </>
                                    )}
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      onChange={(e) => handleStoryImageUpload(index, e)}
                                      disabled={uploadingStoryIndex === index}
                                      className="sr-only"
                                    />
                                  </label>
                                  <span className="text-[10px] text-fg-muted">
                                    Để trống nếu chỉ muốn hiển thị chữ
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                )}

                {/* Thẻ vai diễn & Lời tự bạch cặp đôi (chỉ hiện ở các mẫu phong cách Hồng Kông / Điện ảnh) */}
                {["hong-kong", "saigon-retro", "ngay-xua-co-mot-chuyen-tinh"].includes(draftTemplateId) && (
                  <Card className="space-y-4 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6 lg:shadow-none">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-fg">Vai diễn &amp; Lời tự bạch cặp đôi</h3>
                          {isFreePlan ? (
                            <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                              Gói Standard
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-300">
                              Đã mở khóa
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-fg-muted">
                          Tùy chỉnh danh xưng vai diễn và câu trích dẫn phía sau thẻ lật của cô dâu &amp; chú rể (áp dụng cho các mẫu phong cách Hồng Kông).
                        </p>
                      </div>
                    </div>

                    {isFreePlan ? (
                      <div className="rounded-xl border border-dashed border-border bg-bg/50 p-4 text-center">
                        <Lock className="mx-auto h-6 w-6 text-fg-muted/60" />
                        <p className="mt-2 text-xs font-medium text-fg">
                          Tính năng tùy chỉnh vai diễn &amp; lời tự bạch dành riêng cho gói Standard và Pro
                        </p>
                        <p className="mt-1 text-[11px] text-fg-muted">
                          Nâng cấp gói để cá nhân hóa lời thoại và danh xưng điện ảnh trên thẻ lật của hai bạn.
                        </p>
                        {onOpenUpgrade && (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            className="mt-3"
                            onClick={() => onOpenUpgrade("pro")}
                          >
                            Nâng cấp lên Standard ngay
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Chú rể */}
                        <div className="rounded-xl border border-border bg-bg p-3 space-y-2">
                          <p className="text-xs font-medium text-fg">Chú rể (Nam chính)</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] text-fg-muted">Vai diễn / Danh xưng</label>
                              <Input
                                value={draftContent.castDossier?.groomRole ?? ""}
                                onChange={(e) =>
                                  onDraftChange({
                                    ...draftContent,
                                    castDossier: {
                                      ...draftContent.castDossier,
                                      groomRole: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Mặc định: TRƯỞNG NAM / NAM CHÍNH"
                                maxLength={60}
                                className="h-8 text-xs mt-0.5"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-fg-muted">Lời tự bạch mặt sau thẻ</label>
                              <Input
                                value={draftContent.castDossier?.groomQuote ?? ""}
                                onChange={(e) =>
                                  onDraftChange({
                                    ...draftContent,
                                    castDossier: {
                                      ...draftContent.castDossier,
                                      groomQuote: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Câu nói của chú rể..."
                                maxLength={200}
                                className="h-8 text-xs mt-0.5"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Cô dâu */}
                        <div className="rounded-xl border border-border bg-bg p-3 space-y-2">
                          <p className="text-xs font-medium text-fg">Cô dâu (Nữ chính)</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] text-fg-muted">Vai diễn / Danh xưng</label>
                              <Input
                                value={draftContent.castDossier?.brideRole ?? ""}
                                onChange={(e) =>
                                  onDraftChange({
                                    ...draftContent,
                                    castDossier: {
                                      ...draftContent.castDossier,
                                      brideRole: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Mặc định: ÁI NỮ / NỮ CHÍNH"
                                maxLength={60}
                                className="h-8 text-xs mt-0.5"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-fg-muted">Lời tự bạch mặt sau thẻ</label>
                              <Input
                                value={draftContent.castDossier?.brideQuote ?? ""}
                                onChange={(e) =>
                                  onDraftChange({
                                    ...draftContent,
                                    castDossier: {
                                      ...draftContent.castDossier,
                                      brideQuote: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Câu nói của cô dâu..."
                                maxLength={200}
                                className="h-8 text-xs mt-0.5"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                )}
              </div>
            )}

            {activeSubTab === "gift" && (
              <Card className="space-y-4 p-4 sm:p-6 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 font-sans text-base font-semibold text-fg">
                      <Gift className="h-4 w-4 text-accent-text" aria-hidden="true" />
                      <span>Quà mừng &amp; chuyển khoản</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-fg-muted">
                      Hiển thị trong hộp thoại Quà mừng trên thiệp. Để trống cả hai bên nếu không muốn hiện nút Quà mừng.
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/so-mung?weddingId=${encodeURIComponent(wedding.id)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-medium text-accent-text transition-colors hover:border-accent"
                  >
                    <span>Mở Sổ mừng</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>

                {qrError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger-fg"
                  >
                    {qrError}
                  </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Nhà trai */}
                  <div className="space-y-3 rounded-xl border border-border bg-bg p-4">
                    <p className="font-sans text-sm font-semibold text-accent-text">
                      Tài khoản 1
                    </p>
                    <Input
                      label="Tên hiển thị tài khoản"
                      value={draftContent.gift.groomAccountLabel ?? ""}
                      onChange={(e) => updateGift({ groomAccountLabel: e.target.value })}
                      maxLength={40}
                      placeholder="Tài khoản Nhà ..."
                    />
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-fg">
                        Chọn nhanh ngân hàng (tự sinh VietQR)
                      </label>
                      <select
                        value={
                          VIETNAM_BANKS.find(
                            (b) =>
                              b.shortName.toLowerCase() ===
                              draftContent.gift.groomBankName.trim().toLowerCase(),
                          )?.shortName ?? ""
                        }
                        onChange={(e) => {
                          if (e.target.value) updateGift({ groomBankName: e.target.value });
                        }}
                        className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-base text-fg focus:border-accent focus:outline-none lg:h-9 lg:text-xs"
                      >
                        <option value="">-- Chọn ngân hàng phổ biến --</option>
                        {VIETNAM_BANKS.map((bank) => (
                          <option key={bank.bin} value={bank.shortName}>
                            {bank.shortName} ({bank.bin})
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Ngân hàng"
                      value={draftContent.gift.groomBankName}
                      onChange={(e) => updateGift({ groomBankName: e.target.value })}
                      maxLength={GIFT_TEXT_MAX_LENGTH}
                      placeholder="Ví dụ: Vietcombank"
                      error={fieldErrors["gift.groomBankName"]}
                    />
                    <Input
                      label="Tên tài khoản"
                      value={draftContent.gift.groomAccountName}
                      onChange={(e) => updateGift({ groomAccountName: e.target.value })}
                      maxLength={GIFT_TEXT_MAX_LENGTH}
                      placeholder="NGUYEN HOANG MINH"
                      error={fieldErrors["gift.groomAccountName"]}
                    />
                    <Input
                      label="Số tài khoản"
                      value={draftContent.gift.groomAccountNumber}
                      onChange={(e) => updateGift({ groomAccountNumber: e.target.value })}
                      maxLength={GIFT_ACCOUNT_MAX_LENGTH}
                      placeholder="0123456789"
                      error={fieldErrors["gift.groomAccountNumber"]}
                    />
                    {(() => {
                      const autoQr = buildVietQrImageUrl(
                        draftContent.gift.groomBankName,
                        draftContent.gift.groomAccountNumber,
                        draftContent.gift.groomAccountName,
                      );
                      if (!autoQr || groomQrPhoto) return null;
                      return (
                        <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5">
                          <img
                            src={autoQr}
                            alt="VietQR tự động Tài khoản 1"
                            loading="lazy"
                            decoding="async"
                            className="h-16 w-16 shrink-0 rounded-md border border-border bg-white object-contain"
                          />
                          <p className="text-[11px] leading-relaxed text-emerald-900">
                            <strong>VietQR tự động:</strong> Đã nhận diện ngân hàng &amp; số tài khoản. Khách mở thiệp có thể quét mã ngay mà không cần tự chụp ảnh QR.
                          </p>
                        </div>
                      );
                    })()}

                    <div className="border-t border-border/80 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-fg">Ảnh QR Nhà trai</p>
                        {trialState.isTrial && canUseTrialProFeatures && (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent-text">
                            Mở trong dùng thử
                          </span>
                        )}
                      </div>
                      <div
                        className={cn(
                          "mt-2 flex items-center gap-3",
                          !canUseTrialProFeatures && "opacity-60 grayscale",
                        )}
                      >
                        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
                          {groomQrPhoto ? (
                            <img
                              src={groomQrPhoto.url}
                              alt="QR chuyển khoản nhà trai"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <QrCode className="h-6 w-6 text-fg-muted" aria-hidden="true" />
                          )}
                          {qrBusySlot === "gift-groom" && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                              <Loader2
                                className="h-5 w-5 animate-spin text-accent"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>

                        <input
                          ref={groomQrInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/heic,.heic,.heif"
                          onChange={(e) => handleQrFileSelected("gift-groom", e)}
                          className="hidden"
                        />

                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={!canUseTrialProFeatures || Boolean(qrBusySlot)}
                              onClick={() => groomQrInputRef.current?.click()}
                            >
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{groomQrPhoto ? "Đổi QR" : "Tải ảnh QR"}</span>
                            </Button>
                            {groomQrPhoto && canUseTrialProFeatures && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={Boolean(qrBusySlot)}
                                onClick={() => handleDeleteQrPhoto("gift-groom", groomQrPhoto)}
                                className="text-danger-fg hover:bg-danger-bg"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Xóa QR</span>
                              </Button>
                            )}
                          </div>
                          <p className="text-xs text-fg-muted">
                            {canUseTrialProFeatures
                              ? "Ảnh sẽ được nén tự động để tải nhanh hơn. Tối đa 10 MB."
                              : groomQrPhoto
                                ? "Ảnh QR đang tạm khóa vì đã hết bản dùng thử (ảnh vẫn được giữ nguyên)."
                                : "Chỉ hỗ trợ tải ảnh QR trong 5 ngày dùng thử hoặc gói Standard / Pro."}
                          </p>
                        </div>
                      </div>
                      {!canUseTrialProFeatures && (
                        <div className="mt-2">
                          {onOpenUpgrade ? (
                            <button
                              type="button"
                              onClick={() => onOpenUpgrade("pro")}
                              className="cursor-pointer text-xs font-semibold text-accent-text underline"
                            >
                              Nâng cấp Standard để mở lại ảnh QR →
                            </button>
                          ) : (
                            <Link
                              href="/#bang-gia"
                              className="text-xs font-semibold text-accent-text underline"
                            >
                              Xem bảng giá Standard →
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Nhà gái */}
                  <div
                    className={cn(
                      "space-y-3 rounded-xl border border-border bg-bg p-4",
                      !showBrideGift && "hidden",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-sans text-sm font-semibold text-accent-text">
                        Tài khoản 2
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          updateGift({
                            brideAccountEnabled: false,
                            brideAccountLabel: "",
                            brideBankName: "",
                            brideAccountName: "",
                            brideAccountNumber: "",
                          })
                        }
                        className="text-xs font-medium text-danger-fg hover:underline"
                      >
                        Ẩn tài khoản 2
                      </button>
                    </div>
                    <Input
                      label="Tên hiển thị tài khoản"
                      value={draftContent.gift.brideAccountLabel ?? ""}
                      onChange={(e) => updateGift({ brideAccountLabel: e.target.value })}
                      maxLength={40}
                      placeholder="Tài khoản Nhà ..."
                    />
                    <Input
                      label="Ngân hàng"
                      value={draftContent.gift.brideBankName}
                      onChange={(e) => updateGift({ brideBankName: e.target.value })}
                      maxLength={GIFT_TEXT_MAX_LENGTH}
                      placeholder="Ví dụ: Techcombank"
                      error={fieldErrors["gift.brideBankName"]}
                    />
                    <Input
                      label="Tên tài khoản"
                      value={draftContent.gift.brideAccountName}
                      onChange={(e) => updateGift({ brideAccountName: e.target.value })}
                      maxLength={GIFT_TEXT_MAX_LENGTH}
                      placeholder="TRAN NGOC LAN"
                      error={fieldErrors["gift.brideAccountName"]}
                    />
                    <Input
                      label="Số tài khoản"
                      value={draftContent.gift.brideAccountNumber}
                      onChange={(e) => updateGift({ brideAccountNumber: e.target.value })}
                      maxLength={GIFT_ACCOUNT_MAX_LENGTH}
                      placeholder="0987654321"
                      error={fieldErrors["gift.brideAccountNumber"]}
                    />

                    <div className="border-t border-border/80 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-fg">Ảnh QR Nhà gái</p>
                        {trialState.isTrial && canUseTrialProFeatures && (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent-text">
                            Mở trong dùng thử
                          </span>
                        )}
                      </div>
                      <div
                        className={cn(
                          "mt-2 flex items-center gap-3",
                          !canUseTrialProFeatures && "opacity-60 grayscale",
                        )}
                      >
                        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
                          {brideQrPhoto ? (
                            <img
                              src={brideQrPhoto.url}
                              alt="QR chuyển khoản nhà gái"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <QrCode className="h-6 w-6 text-fg-muted" aria-hidden="true" />
                          )}
                          {qrBusySlot === "gift-bride" && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                              <Loader2
                                className="h-5 w-5 animate-spin text-accent"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>

                        <input
                          ref={brideQrInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/heic,.heic,.heif"
                          onChange={(e) => handleQrFileSelected("gift-bride", e)}
                          className="hidden"
                        />

                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={!canUseTrialProFeatures || Boolean(qrBusySlot)}
                              onClick={() => brideQrInputRef.current?.click()}
                            >
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{brideQrPhoto ? "Đổi QR" : "Tải ảnh QR"}</span>
                            </Button>
                            {brideQrPhoto && canUseTrialProFeatures && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={Boolean(qrBusySlot)}
                                onClick={() => handleDeleteQrPhoto("gift-bride", brideQrPhoto)}
                                className="text-danger-fg hover:bg-danger-bg"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Xóa QR</span>
                              </Button>
                            )}
                          </div>
                          <p className="text-xs text-fg-muted">
                            {canUseTrialProFeatures
                              ? "Ảnh sẽ được nén tự động để tải nhanh hơn. Tối đa 10 MB."
                              : brideQrPhoto
                                ? "Ảnh QR đang tạm khóa vì đã hết bản dùng thử (ảnh vẫn được giữ nguyên)."
                                : "Chỉ hỗ trợ tải ảnh QR trong 5 ngày dùng thử hoặc gói Standard / Pro."}
                          </p>
                        </div>
                      </div>
                      {!canUseTrialProFeatures && (
                        <div className="mt-2">
                          {onOpenUpgrade ? (
                            <button
                              type="button"
                              onClick={() => onOpenUpgrade("pro")}
                              className="cursor-pointer text-xs font-semibold text-accent-text underline"
                            >
                              Nâng cấp Standard để mở lại ảnh QR →
                            </button>
                          ) : (
                            <Link
                              href="/#bang-gia"
                              className="text-xs font-semibold text-accent-text underline"
                            >
                              Xem bảng giá Standard →
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {!showBrideGift && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => updateGift({ brideAccountEnabled: true })}
                  >
                    + Thêm tài khoản
                  </Button>
                )}
              </Card>
            )}

            {activeSubTab === "music" && (
              <div className="space-y-6">
                <MusicEditor
                  weddingId={wedding.id}
                  plan={wedding.plan}
                  effectivePlan={effectivePlan}
                  isTrial={trialState.isTrial}
                  content={draftContent}
                  onChange={onDraftChange}
                  onOpenUpgrade={onOpenUpgrade}
                />

                {/* Đổi đường dẫn thiệp (slug) */}
                <Card className="space-y-3 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6 lg:shadow-none">
                  <div>
                    <h3 className="font-sans text-base font-semibold text-fg">
                      Đường dẫn thiệp cưới (Link chung)
                    </h3>
                    <p className="mt-0.5 text-xs text-fg-muted">
                      Chỉnh sửa phần cuối đường dẫn <code className="font-mono text-fg">/w/{wedding.slug}</code>. Lưu ý: nếu bạn đã gửi link chung cũ cho khách, hãy gửi lại link mới sau khi đổi.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <Input
                        label="Mã đường dẫn mới (chữ thường, số và dấu gạch ngang)"
                        value={slugDraft}
                        onChange={(e) => {
                          setSlugDraft(e.target.value.toLowerCase());
                          setSlugError(null);
                        }}
                        placeholder="minh-khoi-thao-nguyen"
                        maxLength={40}
                        error={slugError ?? undefined}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={savingSlug}
                      disabled={savingSlug || slugDraft.trim() === wedding.slug}
                      onClick={async () => {
                        setSlugError(null);
                        setSavingSlug(true);
                        try {
                          const updated = await updateWedding(wedding.id, {
                            slug: slugDraft.trim(),
                          });
                          setSlugDraft(updated.slug);
                          onSlugChanged?.(updated.slug);
                          showToast(`Đã đổi đường dẫn thiệp thành /w/${updated.slug}`, "success");
                        } catch (err) {
                          setSlugError(
                            err instanceof Error ? err.message : "Không thể đổi đường dẫn lúc này.",
                          );
                        } finally {
                          setSavingSlug(false);
                        }
                      }}
                    >
                      Lưu đường dẫn
                    </Button>
                  </div>
                </Card>

                {/* Video Pre-wedding & Thông báo Email RSVP */}
                <Card className="space-y-3 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFECE6] lg:bg-transparent lg:p-0 lg:pt-6 lg:shadow-none">
                  <div>
                    <h3 className="font-sans text-base font-semibold text-fg">
                      Video Pre-wedding &amp; Thông báo Email
                    </h3>
                    <p className="mt-0.5 text-xs text-fg-muted">
                      Lưu link video phóng sự cưới (YouTube / TikTok) và nhận email thông báo ngay khi có khách xác nhận tham dự.
                    </p>
                  </div>
                  <Input
                    label="Link Video Pre-wedding (YouTube / TikTok — tùy chọn)"
                    value={draftContent.preWeddingVideoUrl ?? ""}
                    onChange={(e) =>
                      onDraftChange({
                        ...draftContent,
                        preWeddingVideoUrl: e.target.value,
                      })
                    }
                    placeholder="https://www.youtube.com/watch?v=..."
                    maxLength={500}
                  />
                  <label
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border border-border bg-bg px-3.5 py-3 text-sm",
                      !draftContent.preWeddingVideoUrl?.trim() && "opacity-60",
                    )}
                  >
                    <span className="min-w-0">
                      <strong className="block font-medium text-fg">
                        Hiện nút &ldquo;Video Pre-wedding&rdquo; dưới Album ảnh
                      </strong>
                      <span className="text-xs text-fg-muted">
                        Khách bấm vào sẽ mở thẳng video trên YouTube / TikTok.
                      </span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={
                        Boolean(draftContent.preWeddingVideoUrl?.trim()) &&
                        draftContent.showPreWeddingVideo !== false
                      }
                      disabled={!draftContent.preWeddingVideoUrl?.trim()}
                      onClick={() =>
                        onDraftChange({
                          ...draftContent,
                          showPreWeddingVideo: draftContent.showPreWeddingVideo === false,
                        })
                      }
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed",
                        draftContent.preWeddingVideoUrl?.trim() &&
                          draftContent.showPreWeddingVideo !== false
                          ? "bg-accent"
                          : "bg-border",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform",
                          draftContent.preWeddingVideoUrl?.trim() &&
                            draftContent.showPreWeddingVideo !== false
                            ? "translate-x-5.5"
                            : "translate-x-1",
                        )}
                      />
                    </button>
                  </label>
                  <label
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border border-border bg-bg px-3.5 py-3 text-sm",
                      canUseTrialProFeatures
                        ? "cursor-pointer"
                        : "cursor-not-allowed opacity-70",
                    )}
                  >
                    <span>
                      <strong className="block font-medium text-fg">
                        Cho phép Xác nhận tham dự (RSVP) ngay trên link chung (/w/...)
                      </strong>
                      <span className="text-xs text-fg-muted">
                        {canUseTrialProFeatures
                          ? "Khách mở link chung có thể tự điền tên, xác nhận tham dự, số người đi cùng và lời chúc (vẫn chống spam Turnstile)."
                          : "Chỉ khả dụng từ gói Standard trở lên (hoặc trong thời gian dùng thử)."}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={canUseTrialProFeatures && draftContent.allowPublicRsvp === true}
                      disabled={!canUseTrialProFeatures}
                      onChange={(e) =>
                        onDraftChange({
                          ...draftContent,
                          allowPublicRsvp: e.target.checked,
                        })
                      }
                      className="h-5 w-5 accent-[#7A1C24]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-bg px-3.5 py-3 text-sm">
                    <span>
                      <strong className="block font-medium text-fg">
                        Gửi Email thông báo khi có khách xác nhận tham dự
                      </strong>
                      <span className="text-xs text-fg-muted">
                        Tự động gửi thông báo qua email mỗi khi khách gửi phản hồi (tối đa 20 email/giờ).
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={draftContent.notifyRsvpEmail === true}
                      onChange={(e) =>
                        onDraftChange({
                          ...draftContent,
                          notifyRsvpEmail: e.target.checked,
                        })
                      }
                      className="h-5 w-5 accent-[#7A1C24]"
                    />
                  </label>
                  {draftContent.notifyRsvpEmail === true && (
                    <div className="rounded-xl border border-border bg-bg px-3.5 py-3">
                      <label
                        htmlFor="notify-rsvp-email-to"
                        className="block text-xs font-medium text-fg"
                      >
                        Email nhận thông báo RSVP riêng (tùy chọn)
                      </label>
                      <Input
                        id="notify-rsvp-email-to"
                        type="email"
                        value={draftContent.notifyRsvpEmailTo ?? ""}
                        maxLength={160}
                        placeholder="Để trống để gửi về email tài khoản"
                        onChange={(e) =>
                          onDraftChange({
                            ...draftContent,
                            notifyRsvpEmailTo: e.target.value,
                          })
                        }
                        className="mt-1.5"
                      />
                      <p className="mt-1 text-[11px] text-fg-muted">
                        Hữu ích khi bạn làm thiệp hộ: điền email cô dâu/chú rể để hệ thống gửi thẳng thông báo RSVP về hộp thư của khách.
                      </p>
                      {fieldErrors["content.notifyRsvpEmailTo"] && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors["content.notifyRsvpEmailTo"]}
                        </p>
                      )}
                    </div>
                  )}
                </Card>

                {/* Đồng quản lý Cô dâu / Chú rể / Gia đình */}
                <div className="lg:border-t lg:border-[#EFECE6] lg:pt-6">
                  <CollaboratorsCard
                    weddingId={wedding.id}
                    plan={wedding.plan}
                    onOpenUpgrade={onOpenUpgrade}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Save Bar trên Desktop (>= 1024px) khi có thay đổi chưa lưu */}
        {(isDirty || saving || saveError) && (
          <div className="hidden lg:flex sticky bottom-4 z-30 items-center justify-between gap-4 rounded-2xl border border-[#B6965E]/55 bg-white/95 px-5 py-3 shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-sm">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  saveError
                    ? "bg-danger-fg"
                    : saving
                      ? "animate-pulse bg-[#B6965E]"
                      : "bg-[#7A2021]",
                )}
                aria-hidden="true"
              />
              <span className="font-medium text-[#1F1D1A]">
                {saveError
                  ? "Chưa lưu được thay đổi — vui lòng kiểm tra lại"
                  : saving
                    ? "Đang lưu thay đổi…"
                    : "Bạn có thay đổi chưa lưu"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isDirty && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onResetDraft}
                  disabled={saving}
                  className="border-[#E8E2D7]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hoàn tác</span>
                </Button>
              )}
              <Button type="submit" variant="primary" size="sm" loading={saving}>
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lưu thay đổi</span>
              </Button>
            </div>
          </div>
        )}
      </form>

      <Dialog
        open={nameConfirmOpen}
        onClose={() => setNameConfirmOpen(false)}
        title="Xác nhận tên cô dâu/chú rể"
        description="Vui lòng kiểm tra kỹ họ tên. Sau khi đã có 3 link khách, mỗi người chỉ được thay đổi tên 1 lần."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-accent/30 bg-accent-soft/40 p-3 text-sm leading-relaxed text-text">
            <p>
              Bạn đang thay đổi tên hiển thị hoặc họ tên đầy đủ của cô dâu/chú rể.
            </p>
            <p className="mt-1 font-semibold">
              Lưu ý: kiểm tra kĩ họ tên vì bạn chỉ có thể thay đổi 1 lần.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setNameConfirmOpen(false)}
              disabled={saving}
            >
              Quay lại kiểm tra
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={saving}
              onClick={async () => {
                setNameConfirmOpen(false);
                await onSave();
              }}
            >
              Xác nhận lưu tên
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Vùng nguy hiểm: xóa thiệp (chỉ hiện trong sub-tab Nhạc nền & Cài đặt) */}
      {activeSubTab === "music" && (
        <Card className="border-danger-border p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-sans text-base font-semibold text-danger-fg">
                Xóa thiệp cưới
              </h3>
              <p className="mt-0.5 text-xs text-fg-muted sm:text-sm">
                Thao tác này sẽ xóa vĩnh viễn thiệp{" "}
                <strong>
                  {draftContent.couple.groomName} &amp; {draftContent.couple.brideName}
                </strong>{" "}
                cùng toàn bộ lễ, ảnh, khách mời và lời chúc liên quan.
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setDeleteConfirmText("");
                setDeleteOpen(true);
              }}
              className="self-start sm:self-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Xóa thiệp này</span>
            </Button>
          </div>
        </Card>
      )}

      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) {
            setDeleteOpen(false);
            setDeleteConfirmText("");
          }
        }}
        title="Xác nhận xóa thiệp cưới"
        description={`Bạn có chắc muốn xóa vĩnh viễn thiệp "${draftContent.couple.groomName} & ${draftContent.couple.brideName}"? Toàn bộ dữ liệu lễ, ảnh cưới, khách mời và lời chúc sẽ bị mất và không thể khôi phục.`}
      >
        <div className="space-y-3">
          {wedding.plan !== "free" && (
            <div className="rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-xs text-danger-fg">
              Lưu ý: Thiệp này đang sử dụng gói trả phí ({getPlanLabel(wedding.plan)}). Sau khi xóa sẽ không thể khôi phục.
            </div>
          )}
          <div>
            <label
              htmlFor="confirm-delete-wedding-input"
              className="block text-xs font-medium text-fg"
            >
              Nhập <strong>XOA</strong> để xác nhận xóa vĩnh viễn:
            </label>
            <input
              id="confirm-delete-wedding-input"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="XOA"
              autoComplete="off"
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-bg px-3 text-base text-fg outline-none focus:border-danger-fg lg:text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteOpen(false);
                setDeleteConfirmText("");
              }}
              disabled={deleting}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              disabled={deleteConfirmText.trim().toUpperCase() !== "XOA"}
              onClick={handleConfirmDeleteWedding}
            >
              Xác nhận xóa
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

