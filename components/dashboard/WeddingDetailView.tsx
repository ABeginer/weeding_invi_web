"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarHeart,
  Check,
  ChevronDown,
  Copy,
  CopyPlus,
  Crown,
  ExternalLink,
  FileEdit,
  Film,
  Image as ImageIcon,
  Lock,
  MailOpen,
  MessageSquareHeart,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Smartphone,
  ShieldCheck,
  Tv,
  Users,
} from "lucide-react";
import { getPlanLabel } from "@/config/plans";
import {
  ApiError,
  buildWeddingLink,
  cloneSecondWedding,
  getWedding,
  updateContent,
} from "@/lib/api";
import { getWeddingTrialState, TRIAL_PUBLIC_VIEW_LIMIT } from "@/lib/server/trial";
import { canExportInvitationVideo } from "@/lib/video/video-plan";
import type {
  WeddingContent,
  WeddingDetail,
  WeddingEvent,
  WeddingPhoto,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { normalizeWeddingContent, toTemplateData } from "@/lib/wedding-data";
import { weddingContentPatchSchema } from "@/lib/wedding-types";
import { TemplatePreviewRenderer } from "@/templates/TemplatePreviewRenderer";
import { MobilePreviewFrame } from "@/components/MobilePreviewFrame";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import type { QuickFilter } from "./GuestTable";
import { WeddingInfoEditor } from "./WeddingInfoEditor";

const EventsManager = dynamic(
  () => import("./EventsManager").then((m) => m.EventsManager),
  { ssr: false },
);
const GuestTable = dynamic(
  () => import("./GuestTable").then((m) => m.GuestTable),
  { ssr: false },
);
const PhotosManager = dynamic(
  () => import("./PhotosManager").then((m) => m.PhotosManager),
  { ssr: false },
);
const StatCards = dynamic(
  () => import("./StatCards").then((m) => m.StatCards),
  { ssr: false },
);
const WishList = dynamic(
  () => import("./WishList").then((m) => m.WishList),
  { ssr: false },
);

const PhotoModerator = dynamic(
  () => import("./PhotoModerator").then((m) => m.PhotoModerator),
  { ssr: false },
);
const AssistantPinManager = dynamic(
  () => import("./AssistantPinManager").then((m) => m.AssistantPinManager),
  { ssr: false },
);
const UpgradeModal = dynamic(
  () => import("./UpgradeModal").then((m) => m.UpgradeModal),
  { ssr: false },
);

export type DetailTab =
  | "info"
  | "events"
  | "photos"
  | "moderation"
  | "assistant"
  | "guests"
  | "wishes"
  | "stats"
  | "preview";

const VideoExportModal = dynamic(
  () => import("./VideoExportModal").then((m) => m.VideoExportModal),
  { ssr: false },
);

interface WeddingDetailViewProps {
  weddingId: string;
}

const DESIGN_SIDEBAR_TABS: {
  id: "info" | "events" | "photos";
  label: string;
  Icon: typeof Users;
}[] = [
    { id: "info", label: "Thông tin cưới", Icon: FileEdit },
    { id: "events", label: "Lễ & địa điểm", Icon: CalendarHeart },
    { id: "photos", label: "Ảnh cưới", Icon: ImageIcon },
  ];

const MANAGE_SIDEBAR_TABS: {
  id: "guests" | "wishes" | "stats";
  label: string;
  Icon: typeof Users;
}[] = [
    { id: "guests", label: "Khách mời", Icon: Users },
    { id: "wishes", label: "Lời chúc", Icon: MessageSquareHeart },
    { id: "stats", label: "Thống kê", Icon: BarChart3 },
  ];

const VIP_SIDEBAR_TABS: {
  id: "moderation" | "assistant";
  label: string;
  Icon: typeof Users;
  badge: string;
}[] = [
    { id: "moderation", label: "Duyệt ảnh LED", Icon: Tv, badge: "Pro" },
    { id: "assistant", label: "Trợ lý & Check-in", Icon: ShieldCheck, badge: "Pro" },
  ];

const SIDEBAR_TABS: {
  id: Exclude<DetailTab, "preview">;
  label: string;
  Icon: typeof Users;
  badge?: string;
}[] = [...DESIGN_SIDEBAR_TABS, ...MANAGE_SIDEBAR_TABS, ...VIP_SIDEBAR_TABS];

export function WeddingDetailView({ weddingId }: WeddingDetailViewProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [wedding, setWedding] = React.useState<WeddingDetail | null>(null);
  const [events, setEvents] = React.useState<WeddingEvent[]>([]);
  const [photos, setPhotos] = React.useState<WeddingPhoto[]>([]);

  const [draftTemplateId, setDraftTemplateId] = React.useState("vuon-o-liu");
  const [draftContent, setDraftContent] = React.useState<WeddingContent | null>(null);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<DetailTab>(() => {
    if (typeof window === "undefined") return "info";
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    const validTabs: DetailTab[] = [
      "info",
      "events",
      "photos",
      "guests",
      "wishes",
      "stats",
      "moderation",
      "assistant",
      "preview",
    ];
    return tabParam && validTabs.includes(tabParam as DetailTab)
      ? (tabParam as DetailTab)
      : "info";
  });
  const [guestFilter, setGuestFilter] = React.useState<QuickFilter>("all");
  const [guestEventId, setGuestEventId] = React.useState<string>("all");
  const [copiedPublic, setCopiedPublic] = React.useState(false);

  const mobileTabNavRef = React.useRef<HTMLElement | null>(null);
  const mobileTabBtnRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  React.useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth >= 1024) return;
    const nav = mobileTabNavRef.current;
    const activeBtn = mobileTabBtnRefs.current[activeTab];
    if (!nav || !activeBtn) return;
    const targetLeft =
      activeBtn.offsetLeft - nav.clientWidth / 2 + activeBtn.clientWidth / 2;
    nav.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [activeTab]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("tab") !== activeTab) {
      url.searchParams.set("tab", activeTab);
      window.history.replaceState(null, "", url.toString());
    }
  }, [activeTab]);

  const [savingInfo, setSavingInfo] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const [pendingTab, setPendingTab] = React.useState<DetailTab | null>(null);
  const [previewOpened, setPreviewOpened] = React.useState(false);
  const [statsRefreshSignal, setStatsRefreshSignal] = React.useState(0);
  const phoneScrollRef = React.useRef<HTMLDivElement | null>(null);

  const [upgradeModalOpen, setUpgradeModalOpen] = React.useState(false);
  const [upgradeTargetPlan, setUpgradeTargetPlan] = React.useState<"pro" | "vip">("pro");
  const [cloningSecond, setCloningSecond] = React.useState(false);
  const [cloneConfirmOpen, setCloneConfirmOpen] = React.useState(false);
  const [checklistDismissed, setChecklistDismissed] = React.useState(false);
  const [checklistExpanded, setChecklistExpanded] = React.useState(false);
  const [mobileChecklistExpanded, setMobileChecklistExpanded] = React.useState(false);
  const [desktopPreviewCollapsed, setDesktopPreviewCollapsed] = React.useState(false);
  const [infoSubTab, setInfoSubTab] = React.useState<
    "basic" | "layout" | "gift" | "music"
  >("basic");
  const [videoExportOpen, setVideoExportOpen] = React.useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = React.useState(false);
  const mobileMoreMenuRef = React.useRef<HTMLDivElement | null>(null);
  const desktopMoreMenuRef = React.useRef<HTMLDivElement | null>(null);
  const [returnFromPreview, setReturnFromPreview] = React.useState<{
    tab: DetailTab;
    scrollY: number;
  }>({
    tab: "info",
    scrollY: 0,
  });
  const lastFailedAutoSaveRef = React.useRef<string | null>(null);
  const latestDraftKeyRef = React.useRef<string>("");

  React.useEffect(() => {
    if (!moreMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const inMobile = mobileMoreMenuRef.current?.contains(target);
      const inDesktop = desktopMoreMenuRef.current?.contains(target);
      if (!inMobile && !inDesktop) {
        setMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [moreMenuOpen]);

  const loadWedding = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWedding(weddingId);
      const normalized = normalizeWeddingContent(data.content);
      setWedding({ ...data, content: normalized });
      setEvents(data.events ?? []);
      setPhotos(data.photos ?? []);
      setDraftTemplateId(data.templateId);
      setDraftContent(normalized);
      setFieldErrors({});
      setSaveError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.assign("/auth/login");
        return;
      }
      setError(
        err instanceof Error ? err.message : "Không tìm thấy thông tin thiệp cưới.",
      );
    } finally {
      setLoading(false);
    }
  }, [weddingId]);

  React.useEffect(() => {
    loadWedding();
  }, [loadWedding]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const search = window.location.search;
    if (search.includes("payment=success")) {
      showToast("Nâng cấp gói thành công!", "success");
      loadWedding();
      window.history.replaceState({}, "", window.location.pathname);
    } else if (search.includes("payment=cancelled")) {
      showToast("Đã hủy giao dịch thanh toán.", "info");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (search.includes("upgrade=second")) {
      setUpgradeTargetPlan("pro");
      setUpgradeModalOpen(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [loadWedding, showToast]);

  const handleCloneSecondWedding = async () => {
    if (!wedding || cloningSecond) return;
    setCloningSecond(true);
    try {
      const res = await cloneSecondWedding(wedding.id);
      if (res.alreadyExists) {
        showToast("Đã mở thiệp thứ 2 của bạn.", "info");
        router.push(`/dashboard/weddings/${res.wedding.id}`);
      } else {
        showToast("Đã tạo & kích hoạt miễn phí thiệp thứ 2! Bạn có thể chỉnh sửa và gửi ngay.", "success");
        router.push(`/dashboard/weddings/${res.wedding.id}`);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không thể tách thiệp thứ 2 lúc này.",
        "error",
      );
    } finally {
      setCloningSecond(false);
    }
  };

  const savedContentJson = React.useMemo(
    () => (wedding ? JSON.stringify(wedding.content) : ""),
    [wedding],
  );
  const deferredDraftContent = React.useDeferredValue(draftContent);
  const draftContentJson = React.useMemo(
    () => (draftContent ? JSON.stringify(draftContent) : ""),
    [draftContent],
  );

  const isDirty = React.useMemo(() => {
    if (!wedding || !draftContent) return false;
    if (draftTemplateId !== wedding.templateId) return true;
    return draftContentJson !== savedContentJson;
  }, [draftContent, draftContentJson, draftTemplateId, savedContentJson, wedding]);

  React.useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const currentDraftKey = React.useMemo(
    () => (draftContentJson ? `${draftTemplateId}:${draftContentJson}` : ""),
    [draftContentJson, draftTemplateId],
  );

  // Tạm dừng auto-save khi đang có dòng nháp rỗng vừa bấm "+ Thêm kỷ niệm" / "+ Thêm mốc"
  // để server không lọc bỏ dòng rỗng và làm biến mất ô nhập trước khi khách kịp gõ.
  const hasPendingEmptyRow = React.useMemo(() => {
    if (!draftContent) return false;
    const hasEmptyStory = (draftContent.story ?? []).some(
      (item) => !item.title?.trim() && !item.content?.trim(),
    );
    const hasEmptyTimeline = (draftContent.timeline ?? []).some(
      (item) => !item.time?.trim() && !item.label?.trim(),
    );
    return hasEmptyStory || hasEmptyTimeline;
  }, [draftContent]);

  const [isLgDesktop, setIsLgDesktop] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLgDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    latestDraftKeyRef.current = currentDraftKey;
  }, [currentDraftKey]);

  const handleSaveInfo = React.useCallback(
    async (
      contentOverride?: WeddingContent,
      options?: { silent?: boolean },
    ): Promise<boolean> => {
      const targetContent = contentOverride ?? draftContent;
      if (!wedding || !targetContent) return false;
      const requestDraftKey = `${draftTemplateId}:${JSON.stringify(targetContent)}`;
      if (!options?.silent) {
        setFieldErrors({});
        setSaveError(null);
      }

      const parsed = weddingContentPatchSchema.safeParse({
        templateId: draftTemplateId,
        content: targetContent,
      });

      if (!parsed.success) {
        lastFailedAutoSaveRef.current = requestDraftKey;
        const nextErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const cleanPath = issue.path.filter((p) => p !== "content").join(".");
          if (cleanPath && !nextErrors[cleanPath]) {
            nextErrors[cleanPath] = issue.message;
          }
        }
        setFieldErrors(nextErrors);
        setSaveError(
          parsed.error.issues[0]?.message ?? "Vui lòng kiểm tra lại thông tin thiệp cưới.",
        );
        return false;
      }

      setSavingInfo(true);
      try {
        const updated = await updateContent(wedding.id, {
          templateId: parsed.data.templateId,
          content: parsed.data.content,
        });
        const normalized = normalizeWeddingContent(updated.content);
        lastFailedAutoSaveRef.current = null;
        setFieldErrors({});
        setSaveError(null);
        setWedding((prev) =>
          prev
            ? {
              ...prev,
              ...updated,
              content: normalized,
              events,
              photos,
            }
            : null,
        );
        if (!options?.silent || latestDraftKeyRef.current === requestDraftKey) {
          setDraftTemplateId(updated.templateId);
          setDraftContent(normalized);
        }
        if (!options?.silent) {
          showToast("Đã lưu thông tin thiệp cưới", "success");
        }
        return true;
      } catch (err) {
        lastFailedAutoSaveRef.current = requestDraftKey;
        if (err instanceof ApiError && err.status === 401) {
          window.location.assign("/auth/login");
          return false;
        }
        if (err instanceof ApiError && err.field) {
          const cleanField = err.field.replace(/^content\./, "");
          setFieldErrors({ [cleanField]: err.message });
        }
        setSaveError(
          err instanceof Error ? err.message : "Không thể lưu thông tin thiệp.",
        );
        return false;
      } finally {
        setSavingInfo(false);
      }
    },
    [draftContent, draftTemplateId, events, photos, showToast, wedding],
  );

  // Tự động lưu toàn bộ thay đổi sau 900ms ngừng gõ (tạm chờ nếu đang có dòng nháp rỗng vừa thêm)
  React.useEffect(() => {
    if (!isDirty || savingInfo || !currentDraftKey || hasPendingEmptyRow) return;
    if (lastFailedAutoSaveRef.current === currentDraftKey) return;
    const timer = window.setTimeout(() => {
      void handleSaveInfo(undefined, { silent: true });
    }, 900);
    return () => window.clearTimeout(timer);
}, [currentDraftKey, handleSaveInfo, hasPendingEmptyRow, isDirty, savingInfo]);

const handleResetDraft = () => {
  if (!wedding) return;
  lastFailedAutoSaveRef.current = null;
  setDraftTemplateId(wedding.templateId);
  setDraftContent(wedding.content);
  setFieldErrors({});
  setSaveError(null);
};

const handleSelectTab = (nextTab: DetailTab) => {
  if (nextTab === activeTab) return;
  if (isDirty && !savingInfo) {
    void handleSaveInfo(undefined, { silent: true });
  }
  if (nextTab === "preview") {
    setReturnFromPreview({
      tab: activeTab,
      scrollY: typeof window !== "undefined" ? window.scrollY : 0,
    });
    setActiveTab("preview");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    return;
  }
  setActiveTab(nextTab);
};

const handleToggleMobilePreview = () => {
  if (activeTab === "preview") {
    const { tab, scrollY } = returnFromPreview;
    const targetTab = tab === "preview" ? "info" : tab;
    setActiveTab(targetTab);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: scrollY, behavior: "auto" });
        });
      });
    }
    return;
  }
  handleSelectTab("preview");
};

const handleNavigateFromStats = (tab: DetailTab, filter?: QuickFilter, eventId?: string) => {
  if (filter) {
    setGuestFilter(filter);
  }
  if (eventId) {
    setGuestEventId(eventId);
  } else if (tab === "guests") {
    setGuestEventId("all");
  }
  setActiveTab(tab);
  if (typeof window !== "undefined" && window.innerWidth < 1024) {
    const target = document.getElementById("dashboard-tab-content");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

const handleEventsChange = (nextEvents: WeddingEvent[]) => {
  setEvents(nextEvents);
  setWedding((prev) => (prev ? { ...prev, events: nextEvents } : null));
  setStatsRefreshSignal((n) => n + 1);
};

const handlePhotosStateChange = (
  nextPhotos: WeddingPhoto[],
  serverContent?: WeddingContent,
) => {
  setPhotos(nextPhotos);
  if (serverContent) {
    const normalizedServer = normalizeWeddingContent(serverContent);
    setWedding((prev) =>
      prev
        ? {
          ...prev,
          photos: nextPhotos,
          content: {
            ...prev.content,
            heroPhotoId: normalizedServer.heroPhotoId,
            groomPhotoId: normalizedServer.groomPhotoId,
            bridePhotoId: normalizedServer.bridePhotoId,
          },
        }
        : null,
    );
    // Đồng bộ slot ảnh mà không làm mất các thay đổi chữ chưa lưu
    setDraftContent((prev) =>
      prev
        ? {
          ...prev,
          heroPhotoId: normalizedServer.heroPhotoId,
          groomPhotoId: normalizedServer.groomPhotoId,
          bridePhotoId: normalizedServer.bridePhotoId,
        }
        : normalizedServer,
    );
  } else {
    setWedding((prev) => (prev ? { ...prev, photos: nextPhotos } : null));
  }
};

const handleCopyPublic = async () => {
  if (!wedding) return;
  const url = buildWeddingLink(wedding.slug);
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
  setCopiedPublic(true);
  showToast("Đã sao chép link thiệp chung", "success");
  window.setTimeout(() => setCopiedPublic(false), 1800);
};

const previewData = React.useMemo(() => {
  if (!wedding || !deferredDraftContent) return null;
  const trialState = getWeddingTrialState(wedding);
  return toTemplateData({
    templateId: draftTemplateId,
    plan: trialState.effectivePlan,
    weddingSlug: wedding.slug,
    content: deferredDraftContent,
    events,
    photos,
  });
}, [deferredDraftContent, draftTemplateId, events, photos, wedding]);

const showLivePhoneAside =
  activeTab === "info" || activeTab === "events" || activeTab === "photos";

if (loading) {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-12 w-full" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-64 lg:col-span-3" />
        <Skeleton className="h-96 lg:col-span-5" />
        <Skeleton className="h-[520px] lg:col-span-4" />
      </div>
    </div>
  );
}

if (error || !wedding || !draftContent || !previewData) {
  return (
    <Card className="p-8 text-center">
      <AlertCircle className="mx-auto h-9 w-9 text-danger-fg" aria-hidden="true" />
      <h1 className="mt-3 font-display text-2xl font-semibold text-fg">
        {error ?? "Không tìm thấy thiệp cưới."}
      </h1>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-fg hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Link>
        <Button variant="outline" onClick={loadWedding}>
          Thử lại
        </Button>
      </div>
    </Card>
  );
}

const renderPhonePreviewCard = () => (
  <div className="space-y-2.5">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 lg:border-[#E8E2D7] lg:bg-white">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold tracking-[0.14em] text-fg uppercase">
          Xem trước thiệp
        </span>
        {isDirty && (
          <span className="rounded-full border border-accent/45 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-text">
            Chưa lưu
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setPreviewOpened((prev) => !prev);
            phoneScrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{previewOpened ? "Đóng bì thư" : "Mở xem nội dung"}</span>
        </button>
        <button
          type="button"
          onClick={() => setDesktopPreviewCollapsed(true)}
          title="Thu gọn xem trước"
          aria-label="Thu gọn xem trước"
          className="hidden cursor-pointer items-center gap-1 rounded-lg border border-[#E8E2D7] bg-[#FAF8F5] px-2 py-1 text-xs font-medium text-[#6B655E] transition-colors hover:border-[#B6965E] hover:text-[#1F1D1A] lg:inline-flex"
        >
          <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div className="mx-auto w-full">
      <PhoneFrame
        enableFloat={false}
        lockedScroll
        desktopOffsetPx={164}
        className="lg:w-full lg:max-w-[356px]"
      >
        <MobilePreviewFrame
          scrollRef={phoneScrollRef}
          lockedScroll={!previewOpened}
        >
          <TemplatePreviewRenderer
            key={draftTemplateId}
            templateId={draftTemplateId}
            data={previewData}
            mode="preview"
            contained
            viewport="phone"
            isOpened={previewOpened}
            onOpenedChange={setPreviewOpened}
            externalMusicControl
          />
        </MobilePreviewFrame>
      </PhoneFrame>
    </div>
  </div>
);

const renderMoreDropdownMenu = () => (
  <div
    role="menu"
    className="absolute left-0 z-40 mt-1.5 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-1.5 shadow-xl sm:left-auto sm:right-0 lg:border-[#E8E2D7] lg:bg-white"
  >
    {canExportInvitationVideo(wedding.plan) ? (
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMoreMenuOpen(false);
          setVideoExportOpen(true);
        }}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-fg transition-colors hover:bg-surface-muted"
      >
        <Film className="h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
        <span>Xuất video thiệp (9:16)</span>
      </button>
    ) : (
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMoreMenuOpen(false);
          setUpgradeTargetPlan("pro");
          setUpgradeModalOpen(true);
        }}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
      >
        <span className="flex items-center gap-2.5">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Xuất video thiệp</span>
        </span>
        <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent-text">
          Standard
        </span>
      </button>
    )}

    {(wedding.plan === "pro" || wedding.plan === "vip") && !wedding.parentWeddingId && (
      wedding.childWedding ? (
        <Link
          href={`/dashboard/weddings/${wedding.childWedding.id}`}
          role="menuitem"
          onClick={() => setMoreMenuOpen(false)}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-fg transition-colors hover:bg-surface-muted"
        >
          <CopyPlus className="h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
          <span>Mở thiệp thứ 2 →</span>
        </Link>
      ) : (
        <button
          type="button"
          role="menuitem"
          disabled={cloningSecond}
          onClick={() => {
            setMoreMenuOpen(false);
            setCloneConfirmOpen(true);
          }}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-fg transition-colors hover:bg-surface-muted disabled:opacity-60"
        >
          <CopyPlus className="h-4 w-4 shrink-0 text-[#7A1C24]" aria-hidden="true" />
          <span>
            {cloningSecond
              ? "Đang tạo thiệp thứ 2..."
              : "Tạo thiệp thứ 2 miễn phí (Nhà Trai / Nhà Gái)"}
          </span>
        </button>
      )
    )}

    {wedding.plan !== "free" && (
      <a
        href={`/led/${wedding.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        role="menuitem"
        onClick={() => setMoreMenuOpen(false)}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-fg transition-colors hover:bg-surface-muted"
      >
        <Tv className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
        <span>Mở màn hình LED tiệc cưới</span>
      </a>
    )}
  </div>
);

const handleOpenUpgradeFromHeader = async () => {
  if (wedding.parentWeddingId && wedding.plan === "free") {
    setCloningSecond(true);
    try {
      await cloneSecondWedding(wedding.parentWeddingId);
      showToast("Đã kích hoạt miễn phí thiệp thứ 2!", "success");
      await loadWedding();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không thể kích hoạt thiệp thứ 2 lúc này.",
        "error",
      );
    } finally {
      setCloningSecond(false);
    }
    return;
  }
  setUpgradeTargetPlan(wedding.plan === "free" ? "pro" : "vip");
  setUpgradeModalOpen(true);
};

return (
  <div className="space-y-3.5 pb-28 lg:space-y-4 lg:pb-6">
    {/* Desktop Compact Sticky Wedding Header (>= 1024px) */}
    <div className="hidden lg:flex lg:min-h-16 lg:items-center lg:justify-between lg:gap-4 lg:border-b lg:border-[#E8E2D7] lg:py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          href="/dashboard"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#6B655E] transition-colors hover:bg-white hover:text-[#7A2021]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tất cả thiệp</span>
        </Link>

        <span className="h-4 w-px shrink-0 bg-[#E8E2D7]" aria-hidden="true" />

        <h1 className="truncate font-display text-xl font-semibold text-[#1F1D1A] xl:text-2xl">
          {draftContent.couple.groomName} &amp; {draftContent.couple.brideName}
        </h1>

        <span
          className={cn(
            "shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
            wedding.plan === "free" && "border-[#E8E2D7] bg-white text-[#4A453E]",
            wedding.plan === "pro" &&
            "border-[#B6965E] bg-[#C4A46C]/25 text-[#6D5324] font-semibold",
            wedding.plan === "vip" &&
            "border-vip-border bg-vip-bg text-vip-fg font-semibold",
          )}
        >
          Gói {getPlanLabel(wedding.plan)}
        </span>

        {wedding.plan !== "vip" && !getWeddingTrialState(wedding).isTrial && (
          <button
            type="button"
            disabled={cloningSecond}
            onClick={handleOpenUpgradeFromHeader}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#B6965E]/50 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#7A2021] transition-colors hover:border-[#B6965E] hover:bg-[#FAF8F5] disabled:opacity-60"
          >
            <Crown className="h-3 w-3 text-[#B6965E]" aria-hidden="true" />
            <span>
              {wedding.parentWeddingId && wedding.plan === "free"
                ? "Kích hoạt thiệp 2"
                : `Nâng cấp ${wedding.plan === "free" ? "Standard / Pro" : "lên Pro"}`}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopyPublic}
          title="Nhấn để sao chép link thiệp chung"
          className="hidden xl:inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E2D7] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#6B655E] transition-colors hover:border-[#B6965E] hover:text-[#1F1D1A]"
        >
          <span className="max-w-[160px] truncate font-mono text-[11px] text-[#7A2021]">
            {wedding.slug}
          </span>
          {copiedPublic ? (
            <Check className="h-3 w-3 text-success-fg" aria-hidden="true" />
          ) : (
            <Copy className="h-3 w-3 text-[#8C8275]" aria-hidden="true" />
          )}
        </button>

        {isDirty && (
          <span className="shrink-0 rounded-full border border-[#C4A46C]/60 bg-[#FAF3E3] px-2 py-0.5 text-[11px] font-medium text-[#7A2021]">
            Chưa lưu
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopyPublic}
          className="border-[#E8E2D7] bg-white hover:border-[#B6965E] hover:bg-[#FAF8F5]"
        >
          {copiedPublic ? (
            <Check className="h-3.5 w-3.5 text-success-fg" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#6B655E]" aria-hidden="true" />
          )}
          <span>{copiedPublic ? "Đã chép link chung" : "Sao chép link chung"}</span>
        </Button>
        <a
          href={`/w/${wedding.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E8E2D7] bg-white px-3 text-sm font-medium text-[#1F1D1A] transition-colors hover:border-[#B6965E] hover:text-[#7A2021]"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mở trang thiệp</span>
        </a>

        <div ref={desktopMoreMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreMenuOpen((prev) => !prev)}
            aria-expanded={moreMenuOpen}
            aria-haspopup="menu"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E8E2D7] bg-white px-3 text-sm font-medium text-[#1F1D1A] transition-colors hover:border-[#B6965E] hover:text-[#7A2021]"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Thao tác khác</span>
          </button>
          {moreMenuOpen && renderMoreDropdownMenu()}
        </div>
      </div>
    </div>

    {/* Mobile & Tablet Compact Header (< 1024px) */}
    <div className="space-y-2.5 border-b border-[#E8E2D7] pb-3 lg:hidden">
      {/* Row 1: Utility & Plan Strip */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#6B655E] transition-colors hover:text-[#7A2021]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tất cả</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
              wedding.plan === "free" && "border-[#E8E2D7] bg-white text-[#4A453E]",
              wedding.plan === "pro" &&
              "border-[#B6965E] bg-[#C4A46C]/25 text-[#6D5324] font-semibold",
              wedding.plan === "vip" &&
              "border-vip-border bg-vip-bg text-vip-fg font-semibold",
            )}
          >
            Gói {getPlanLabel(wedding.plan)}
          </span>
          {wedding.plan !== "vip" && !getWeddingTrialState(wedding).isTrial && (
            <button
              type="button"
              disabled={cloningSecond}
              onClick={handleOpenUpgradeFromHeader}
              className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-full border border-[#B6965E]/60 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#7A2021] transition hover:bg-[#FAF8F5] disabled:opacity-60"
            >
              <Crown className="h-3 w-3 text-[#B6965E]" aria-hidden="true" />
              <span>
                {wedding.parentWeddingId && wedding.plan === "free"
                  ? "Kích hoạt thiệp 2"
                  : `Nâng cấp ${wedding.plan === "free" ? "Standard" : "Pro"}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Couple Title + Tappable Slug */}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate font-display text-xl font-semibold leading-tight text-[#1F1D1A] sm:text-2xl">
            {draftContent.couple.groomName} &amp; {draftContent.couple.brideName}
          </h1>
          {isDirty && (
            <span className="shrink-0 rounded-full border border-[#C4A46C]/60 bg-[#FAF3E3] px-2 py-0.5 text-[10px] font-semibold text-[#7A2021]">
              Chưa lưu
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopyPublic}
          className="mt-0.5 inline-flex max-w-full cursor-pointer items-center gap-1 text-xs text-[#6B655E] transition-colors hover:text-[#7A2021]"
        >
          <span className="truncate font-mono text-[11px] text-[#7A2021]">
            {wedding.slug}
          </span>
          {copiedPublic ? (
            <Check className="h-3 w-3 shrink-0 text-success-fg" aria-hidden="true" />
          ) : (
            <Copy className="h-3 w-3 shrink-0 text-[#8C8275]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Row 3: Unified Action Bar */}
      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
        <button
          type="button"
          onClick={handleCopyPublic}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E8E2D7] bg-white px-3 text-xs font-medium text-[#1F1D1A] transition-colors hover:border-[#B6965E]"
        >
          {copiedPublic ? (
            <Check className="h-3.5 w-3.5 text-success-fg" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#6B655E]" aria-hidden="true" />
          )}
          <span className="truncate">
            {copiedPublic ? "Đã sao chép link" : "Sao chép link"}
          </span>
        </button>

        <a
          href={`/w/${wedding.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E8E2D7] bg-white px-3 text-xs font-medium text-[#1F1D1A] transition-colors hover:border-[#B6965E]"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#7A2021]" aria-hidden="true" />
          <span>Mở thiệp</span>
        </a>

        <div ref={mobileMoreMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreMenuOpen((prev) => !prev)}
            aria-expanded={moreMenuOpen}
            aria-haspopup="menu"
            aria-label="Thao tác khác"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E8E2D7] bg-white text-[#1F1D1A] transition-colors hover:border-[#B6965E]"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
          {moreMenuOpen && (
            <div className="[&>div]:left-auto [&>div]:right-0">
              {renderMoreDropdownMenu()}
            </div>
          )}
        </div>
      </div>
    </div>

    {/* Banner nổi bật: Quyền lợi tặng kèm thiệp Nhà Trai / Nhà Gái thứ 2 miễn phí */}
    {(wedding.plan === "pro" || wedding.plan === "vip") &&
      !wedding.parentWeddingId &&
      !wedding.childWedding && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#B89B72]/45 bg-[#FAF8F5] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#B89B72]/40 bg-white text-[#7A1C24]">
              <CopyPlus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1D1A]">
                Tặng kèm miễn phí thiệp thứ 2 cho Nhà Trai / Nhà Gái
              </p>
              <p className="mt-0.5 text-xs text-[#6B655E]">
                Nhân bản toàn bộ giao diện, ảnh cưới và danh sách buổi lễ sang một thiệp độc lập để hai gia đình quản lý riêng.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={cloningSecond}
            onClick={() => setCloneConfirmOpen(true)}
            className="shrink-0"
          >
            <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tạo thiệp thứ 2 miễn phí</span>
          </Button>
        </div>
      )}

    {/* Checklist chuẩn bị thiệp nhanh cho cặp đôi mới */}
    {!checklistDismissed && (() => {
      const steps = [
        {
          id: "info" as const,
          subTab: "basic" as const,
          label: "Điền tên & ngày cưới",
          done: Boolean(
            draftContent.couple?.groomName?.trim() &&
            draftContent.couple?.brideName?.trim() &&
            draftContent.date,
          ),
        },
        {
          id: "events" as const,
          label: "Thêm địa điểm & bản đồ",
          done: events.length > 0,
        },
        {
          id: "photos" as const,
          label: "Tải ảnh cưới lên thiệp",
          done: photos.length > 0,
        },
        {
          id: "info" as const,
          subTab: "gift" as const,
          label: "Nhập tài khoản mừng cưới",
          done: Boolean(
            draftContent.gift?.groomAccountNumber?.trim() ||
            draftContent.gift?.brideAccountNumber?.trim(),
          ),
        },
      ];
      const doneCount = steps.filter((s) => s.done).length;
      if (doneCount >= steps.length) return null;
      const nextStep = steps.find((s) => !s.done) ?? steps[0];
      const handleChecklistStepClick = (step: (typeof steps)[number]) => {
        handleSelectTab(step.id);
        if (step.id === "info" && "subTab" in step && step.subTab) {
          setInfoSubTab(step.subTab);
        }
      };
      return (
        <>
          {/* Desktop Slim Inline Onboarding Progress Strip (>= 1024px) */}
          <div className="hidden lg:block space-y-2">
            <div className="flex h-11 items-center justify-between gap-4 rounded-xl border border-[#E8E2D7] bg-white px-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#1F1D1A]">
                  Tiến độ:{" "}
                  <span className="text-[#7A2021]">
                    {doneCount}/{steps.length} bước
                  </span>
                </span>
                <div
                  className="grid w-32 grid-cols-4 gap-1"
                  aria-label={`Hoàn thành ${doneCount} trên ${steps.length} bước`}
                >
                  {steps.map((step, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "h-1.5 rounded-full transition-colors",
                        step.done ? "bg-[#2F6F4E]" : "bg-[#EFECE6]",
                      )}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleChecklistStepClick(nextStep)}
                className="min-w-0 truncate cursor-pointer text-xs font-medium text-[#6B655E] transition-colors hover:text-[#7A2021]"
              >
                Bước tiếp theo:{" "}
                <span className="font-semibold text-[#7A2021] underline decoration-[#B6965E]/50 underline-offset-2">
                  {nextStep.label} →
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setChecklistExpanded((prev) => !prev)}
                  className="cursor-pointer text-xs font-medium text-[#6B655E] hover:text-[#1F1D1A]"
                >
                  {checklistExpanded ? "Thu gọn" : "Chi tiết"}
                </button>
                <span className="h-3.5 w-px bg-[#E8E2D7]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setChecklistDismissed(true)}
                  className="cursor-pointer text-xs text-[#8C8275] hover:text-[#1F1D1A]"
                >
                  Ẩn
                </button>
              </div>
            </div>

            {checklistExpanded && (
              <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#E8E2D7] bg-white p-2.5">
                {steps.map((step) => (
                  <button
                    key={step.label}
                    type="button"
                    onClick={() => handleChecklistStepClick(step)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors",
                      step.done
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                        : "border-[#EFECE6] bg-[#FAF8F5] text-[#4A453E] hover:border-[#B6965E]",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                        step.done
                          ? "bg-emerald-600 text-white"
                          : "border border-[#B6965E] text-[#8A6D3B]",
                      )}
                    >
                      {step.done ? "✓" : "•"}
                    </span>
                    <span className="truncate">{step.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Collapsible Single-Line Onboarding Progress Bar (< 1024px) */}
          <div className="space-y-2 lg:hidden">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E8E2D7] bg-white px-3.5 py-2.5">
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[11px] font-semibold text-[#1F1D1A]">
                  Tiến độ:{" "}
                  <span className="text-[#7A2021]">
                    {doneCount}/{steps.length}
                  </span>
                </span>
                <div
                  className="grid w-14 grid-cols-4 gap-0.5"
                  aria-label={`Hoàn thành ${doneCount} trên ${steps.length} bước`}
                >
                  {steps.map((step, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "h-1.5 rounded-full transition-colors",
                        step.done ? "bg-[#2F6F4E]" : "bg-[#EFECE6]",
                      )}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleChecklistStepClick(nextStep)}
                className="min-w-0 flex-1 truncate cursor-pointer text-left text-xs font-semibold text-[#7A2021] underline decoration-[#B6965E]/50 underline-offset-2"
              >
                {nextStep.label} →
              </button>

              <button
                type="button"
                onClick={() => setMobileChecklistExpanded((prev) => !prev)}
                aria-expanded={mobileChecklistExpanded}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11px] font-medium text-[#6B655E]"
              >
                <span>Chi tiết</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    mobileChecklistExpanded && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>

            {mobileChecklistExpanded && (
              <div className="rounded-xl border border-[#E8E2D7] bg-white p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {steps.map((step) => (
                    <button
                      key={step.label}
                      type="button"
                      onClick={() => handleChecklistStepClick(step)}
                      className={cn(
                        "flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-medium transition-colors",
                        step.done
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                          : "border-[#EFECE6] bg-[#FAF8F5] text-[#4A453E] hover:border-[#7A2021]/40",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                          step.done
                            ? "bg-emerald-600 text-white"
                            : "border border-[#B6965E] text-[#8A6D3B]",
                        )}
                      >
                        {step.done ? "✓" : "•"}
                      </span>
                      <span className="truncate">{step.label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex justify-end border-t border-[#EFECE6] pt-2">
                  <button
                    type="button"
                    onClick={() => setChecklistDismissed(true)}
                    className="cursor-pointer text-[11px] text-[#8C8275] hover:text-[#1F1D1A]"
                  >
                    Ẩn gợi ý này
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      );
    })()}

    {/* Banner trạng thái Dùng thử 5 ngày gọn gàng: chỉ hiện số view, số khách + nút nâng cấp */}
    {(() => {
      const trialState = getWeddingTrialState(wedding);
      if (!trialState.isTrial) return null;
      return (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[#C8AD7F]/60 bg-[#FAF3E3] px-4 py-3 text-sm text-[#3D2E1A] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="inline-flex items-center rounded-full bg-[#7A1C24] px-3 py-1 text-sm font-semibold text-white sm:text-xs">
              {trialState.isLocked
                ? trialState.mode === "trial_expired_views"
                  ? `Đã đạt ${TRIAL_PUBLIC_VIEW_LIMIT}/${TRIAL_PUBLIC_VIEW_LIMIT} lượt xem`
                  : "Hết 5 ngày dùng thử"
                : `Dùng thử · Còn ${trialState.daysRemaining} ngày`}
            </span>
            <span className="text-sm font-medium text-[#574938]">
              Link chung: {trialState.publicViewsUsed}/{trialState.publicViewsLimit} lượt xem · Tối đa 10 khách mời
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setUpgradeTargetPlan("pro");
              setUpgradeModalOpen(true);
            }}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7A1C24] px-5 text-base font-semibold text-white shadow-xs transition hover:bg-[#5E141B] sm:h-10 sm:text-sm"
          >
            <Crown className="h-4 w-4" aria-hidden="true" />
            <span>Kích hoạt Standard (159.000đ)</span>
          </button>
        </div>
      );
    })()}

    {/* Thanh tab ngang trên màn hình nhỏ / tablet kèm chỉ báo cuộn phải (< 1024px) */}
    <div className="relative -mx-4 lg:hidden">
      <nav
        ref={mobileTabNavRef}
        aria-label="Mục quản lý thiệp (di động)"
        className="overflow-x-auto border-b border-[#E8E2D7] px-4 pr-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex min-w-max gap-1">
          {SIDEBAR_TABS.map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  mobileTabBtnRefs.current[id] = el;
                }}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleSelectTab(id);
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-none border-0 border-b-2 bg-transparent px-3 py-2.5 text-sm whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B6965E]",
                  active
                    ? "border-[#B6965E] font-semibold text-[#7A2021]"
                    : "border-transparent font-medium text-[#6B655E] hover:border-[#E8E2D7] hover:text-[#1F1D1A]",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#7A2021]" : "text-[#8C8275]",
                  )}
                  aria-hidden="true"
                />
                <span>{label}</span>
                {badge && (
                  <span className="rounded bg-[#C4A46C]/20 px-1.5 py-0.2 text-[9px] font-bold text-[#8A6D3B]">
                    {badge}
                  </span>
                )}
                {id === "info" && isDirty && (
                  <span
                    className="h-2 w-2 rounded-full bg-[#7A2021]"
                    aria-label="Có thay đổi chưa lưu"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-bg via-bg/80 to-transparent"
      />
    </div>

    {/* Bố cục desktop (>= 1024px): Sidebar trái cố định w-60 + Khu vực làm việc (Form + Sticky Preview hoặc Full-width) */}
    <div className="grid grid-cols-1 gap-6 lg:flex lg:items-start lg:gap-6">
      <aside className="hidden lg:block lg:w-60 lg:shrink-0">
        <nav
          aria-label="Mục quản lý thiệp"
          className="sticky top-16 rounded-2xl border border-[#E8E2D7] bg-white p-2.5 space-y-4"
        >
          {/* Nhóm 1: Thiết kế thiệp */}
          <div className="space-y-1">
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-[#8C8275] uppercase">
              THIẾT KẾ THIỆP
            </p>
            {DESIGN_SIDEBAR_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSelectTab(id);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B6965E]",
                    active
                      ? "bg-[#C4A46C]/22 font-semibold text-[#7A2021]"
                      : "bg-transparent font-medium text-[#5C5752] hover:bg-[#FAF8F5] hover:text-[#1F1D1A]",
                  )}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#7A2021]" : "text-[#8C8275]",
                      )}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </span>
                  {id === "info" && isDirty && (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-[#7A2021]"
                      aria-label="Chưa lưu"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Nhóm 2: Quản lý & Sảnh tiệc */}
          <div className="space-y-1">
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-[#8C8275] uppercase">
              QUẢN LÝ &amp; SẢNH TIỆC
            </p>
            {MANAGE_SIDEBAR_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSelectTab(id);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B6965E]",
                    active
                      ? "bg-[#C4A46C]/22 font-semibold text-[#7A2021]"
                      : "bg-transparent font-medium text-[#5C5752] hover:bg-[#FAF8F5] hover:text-[#1F1D1A]",
                  )}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#7A2021]" : "text-[#8C8275]",
                      )}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </span>
                </button>
              );
            })}

            <div className="my-2 border-t border-[#EFECE6]" aria-hidden="true" />

            {VIP_SIDEBAR_TABS.map(({ id, label, Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSelectTab(id);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B6965E]",
                    active
                      ? "bg-[#C4A46C]/22 font-semibold text-[#7A2021]"
                      : "bg-transparent font-medium text-[#5C5752] hover:bg-[#FAF8F5] hover:text-[#1F1D1A]",
                  )}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#7A2021]" : "text-[#8C8275]",
                      )}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide",
                      active
                        ? "bg-[#7A2021] text-white"
                        : "bg-[#C4A46C]/20 text-[#8A6D3B]",
                    )}
                  >
                    {badge}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </aside>

      <div
        className={cn(
          "min-w-0 flex-1",
          isLgDesktop &&
          showLivePhoneAside &&
          !desktopPreviewCollapsed &&
          "lg:grid lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px] lg:gap-6 lg:items-start",
        )}
      >
        <section id="dashboard-tab-content" className="min-w-0">
          {isLgDesktop && showLivePhoneAside && desktopPreviewCollapsed && (
            <div className="mb-3 hidden justify-end lg:flex">
              <button
                type="button"
                onClick={() => setDesktopPreviewCollapsed(false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E8E2D7] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition-colors hover:border-[#B6965E] hover:text-[#7A2021]"
              >
                <PanelRightOpen className="h-3.5 w-3.5 text-[#B6965E]" aria-hidden="true" />
                <span>Mở xem trước</span>
              </button>
            </div>
          )}

          {activeTab === "info" && (
            <div className="space-y-6">
              <WeddingInfoEditor
                wedding={wedding}
                draftContent={draftContent}
                draftTemplateId={draftTemplateId}
                photos={photos}
                isDirty={isDirty}
                saving={savingInfo}
                saveError={saveError}
                fieldErrors={fieldErrors}
                activeSubTab={infoSubTab}
                onSubTabChange={setInfoSubTab}
                onDraftChange={setDraftContent}
                onTemplateChange={(tplId) => {
                  setDraftTemplateId(tplId);
                  setPreviewOpened(false);
                }}
                onPhotosStateChange={handlePhotosStateChange}
                onSave={handleSaveInfo}
                onResetDraft={handleResetDraft}
                onDeleted={() => router.replace("/dashboard")}
                onOpenUpgrade={(plan) => {
                  setUpgradeTargetPlan(plan);
                  setUpgradeModalOpen(true);
                }}
                onSlugChanged={(nextSlug) => {
                  setWedding((prev) => (prev ? { ...prev, slug: nextSlug } : prev));
                }}
              />
            </div>
          )}

          {activeTab === "events" && (
            <EventsManager
              weddingId={wedding.id}
              plan={wedding.plan}
              events={events}
              defaultDateIso={draftContent.date}
              onEventsChange={handleEventsChange}
            />
          )}

          {activeTab === "photos" && (
            <PhotosManager
              templateId={draftTemplateId}
              weddingId={wedding.id}
              weddingSlug={wedding.slug}
              plan={wedding.plan}
              content={draftContent}
              photos={photos}
              ledToken={wedding.ledToken}
              onPhotosStateChange={handlePhotosStateChange}
            />
          )}

          {activeTab === "moderation" && (
            <PhotoModerator
              weddingSlug={wedding.slug}
              weddingId={wedding.id}
              plan={wedding.plan}
              coupleTitle={
                [draftContent.couple?.groomName, draftContent.couple?.brideName]
                  .filter(Boolean)
                  .join(" & ") || "Tiệc Cưới"
              }
              weddingDate={draftContent.date}
              photos={photos}
              initialApprovalMode={draftContent.photoApprovalMode}
              initialModeration={draftContent.photoModeration}
              onModerationChange={(nextMod, nextMode) => {
                const next = {
                  ...draftContent,
                  photoModeration: nextMod,
                  ...(nextMode ? { photoApprovalMode: nextMode } : {}),
                };
                setDraftContent(next);
                setWedding((prev) =>
                  prev
                    ? {
                      ...prev,
                      content: {
                        ...prev.content,
                        photoModeration: nextMod,
                        ...(nextMode ? { photoApprovalMode: nextMode } : {}),
                      },
                    }
                    : prev,
                );
              }}
              onPhotoDeleted={(photoId) => {
                setPhotos((prev) => prev.filter((p) => p.id !== photoId));
              }}
            />
          )}

          {activeTab === "assistant" && (
            <AssistantPinManager
              weddingId={wedding.id}
              weddingSlug={wedding.slug}
              plan={wedding.plan}
              content={draftContent}
              onContentChange={(nextContent) => {
                setDraftContent(nextContent);
                setWedding((prev) => (prev ? { ...prev, content: nextContent } : prev));
              }}
            />
          )}

          {activeTab === "guests" && (
            <GuestTable
              weddingId={wedding.id}
              plan={wedding.plan}
              isTrial={getWeddingTrialState(wedding).isTrial}
              isTrialExpired={getWeddingTrialState(wedding).mode === "trial_expired_time"}
              onRequestUpgrade={() => {
                setUpgradeTargetPlan("pro");
                setUpgradeModalOpen(true);
              }}
              events={events}
              mealMode={draftContent.mealMode ?? "meat"}
              onMealModeChange={(mode) => {
                const next = { ...draftContent, mealMode: mode };
                setDraftContent(next);
                void handleSaveInfo(next);
              }}
              onGuestsChanged={() => setStatsRefreshSignal((n) => n + 1)}
              initialFilter={guestFilter}
              initialEventId={guestEventId}
            />
          )}

          {activeTab === "wishes" && (
            <WishList
              weddingId={wedding.id}
              wishesHidden={(draftContent.hiddenSections ?? []).includes("rsvp")}
              showOnCard={draftContent.showWishesOnCard === true}
              approvalMode={draftContent.wishApprovalMode === "auto" ? "auto" : "manual"}
              displayStyle={draftContent.wishDisplayStyle === "overlay" ? "overlay" : "box"}
              onToggleShowOnCard={(next) => {
                const updated = { ...draftContent, showWishesOnCard: next };
                setDraftContent(updated);
                void handleSaveInfo(updated);
              }}
              onApprovalModeChange={(mode) => {
                setDraftContent((prev) =>
                  prev ? { ...prev, wishApprovalMode: mode } : prev,
                );
                setWedding((prev) =>
                  prev ? { ...prev, content: { ...prev.content, wishApprovalMode: mode } } : prev,
                );
              }}
              onDisplayStyleChange={(style) => {
                const updated = { ...draftContent, wishDisplayStyle: style };
                setDraftContent(updated);
                void handleSaveInfo(updated);
              }}
            />
          )}

          {activeTab === "stats" && (
            <StatCards
              weddingId={wedding.id}
              refreshSignal={statsRefreshSignal}
              onNavigate={handleNavigateFromStats}
            />
          )}

          {activeTab === "preview" && (
            <div className="mx-auto max-w-md">{renderPhonePreviewCard()}</div>
          )}
        </section>

        {isLgDesktop && showLivePhoneAside && !desktopPreviewCollapsed && (
          <aside className="hidden lg:block lg:sticky lg:top-20 lg:w-[340px] xl:w-[370px]">
            {renderPhonePreviewCard()}
          </aside>
        )}
      </div>
    </div>

    {/* Thanh cố định đáy màn hình (< lg): Trạng thái tự động lưu + Nút Lưu (khi có sửa đổi) + Xem thử thiệp / Quay về */}
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E8E2D7] bg-white/95 px-3.5 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-lg backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#6B655E]">
          {savingInfo ? (
            <>
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#B6965E]" aria-hidden="true" />
              <span className="truncate">Đang lưu…</span>
            </>
          ) : saveError ? (
            <>
              <AlertCircle className="h-4 w-4 shrink-0 text-danger-fg" aria-hidden="true" />
              <span className="truncate text-danger-fg">Chưa lưu được</span>
            </>
          ) : isDirty ? (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#7A2021]" aria-hidden="true" />
              <span className="truncate font-semibold text-[#7A2021]">Chưa lưu</span>
            </>
          ) : (
            <>
              <Check className="h-4 w-4 shrink-0 text-success-fg" aria-hidden="true" />
              <span className="truncate">Đã tự động lưu</span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {activeTab === "info" && isDirty && (
            <button
              type="button"
              disabled={savingInfo}
              onClick={() => void handleSaveInfo()}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full border border-[#7A2021] bg-white px-3.5 text-xs font-semibold text-[#7A2021] transition-colors hover:bg-[#FAF8F5] disabled:opacity-50"
            >
              {savingInfo ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMobilePreview}
            className={cn(
              "inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-sm transition-colors",
              activeTab === "preview"
                ? "border border-[#E8E2D7] bg-[#FAF8F5] text-[#1F1D1A]"
                : "bg-[#7A2021] text-white hover:bg-[#5E141B]",
            )}
          >
            {activeTab === "preview" ? (
              <>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Quay về</span>
              </>
            ) : (
              <>
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Xem thử thiệp</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>

    {/* Hộp thoại xác nhận khi có thay đổi chưa lưu ở tab Thông tin cưới */}
    <Dialog
      open={Boolean(pendingTab)}
      onClose={() => !savingInfo && setPendingTab(null)}
      title="Bạn có thay đổi chưa lưu"
      description="Thông tin cưới bạn vừa chỉnh sửa chưa được lưu lên máy chủ. Bạn muốn lưu trước khi chuyển mục không?"
    >
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button
          variant="ghost"
          disabled={savingInfo}
          onClick={() => setPendingTab(null)}
        >
          Ở lại
        </Button>
        <Button
          variant="outline"
          disabled={savingInfo}
          onClick={() => {
            const dest = pendingTab;
            handleResetDraft();
            setPendingTab(null);
            if (dest) setActiveTab(dest);
          }}
        >
          Bỏ thay đổi
        </Button>
        <Button
          variant="primary"
          loading={savingInfo}
          onClick={async () => {
            const dest = pendingTab;
            const ok = await handleSaveInfo();
            if (ok) {
              setPendingTab(null);
              if (dest) setActiveTab(dest);
            } else {
              setPendingTab(null);
            }
          }}
        >
          Lưu &amp; chuyển
        </Button>
      </div>
    </Dialog>

    {/* Hộp thoại xác nhận tạo thiệp thứ 2 miễn phí (Nhà Trai / Nhà Gái) */}
    <Dialog
      open={cloneConfirmOpen}
      onClose={() => !cloningSecond && setCloneConfirmOpen(false)}
      title="Tạo thiệp thứ 2 miễn phí (Nhà Trai / Nhà Gái)"
      description="Hệ thống sẽ tạo thêm một thiệp độc lập với đường dẫn riêng để bạn gửi riêng cho khách nhà gái / nhà trai."
    >
      <div className="space-y-3 text-xs leading-relaxed text-fg-muted">
        <ul className="list-disc space-y-1.5 pl-4 text-fg">
          <li>Sao chép sẵn mẫu thiệp, ảnh cưới, lời mời và tự động đảo thứ tự hiển thị Nhà Trai ↔ Nhà Gái.</li>
          <li>Danh sách khách mời, lời chúc và sổ mừng sẽ bắt đầu mới hoàn toàn (không lẫn với thiệp 1).</li>
          <li><strong>Hoàn toàn miễn phí</strong> trong gói Standard — thiệp thứ 2 được kích hoạt ngay để bạn chỉnh sửa và gửi cho khách.</li>
        </ul>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={cloningSecond}
            onClick={() => setCloneConfirmOpen(false)}
          >
            Để sau
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={cloningSecond}
            onClick={async () => {
              setCloneConfirmOpen(false);
              await handleCloneSecondWedding();
            }}
          >
            Tạo thiệp thứ 2 ngay
          </Button>
        </div>
      </div>
    </Dialog>

    {videoExportOpen && wedding && canExportInvitationVideo(wedding.plan) && (
      <VideoExportModal
        open={videoExportOpen}
        onClose={() => setVideoExportOpen(false)}
        wedding={wedding}
        draftContent={draftContent}
        events={events}
        photos={photos}
      />
    )}

    {upgradeModalOpen && wedding && (
      <UpgradeModal
        open={upgradeModalOpen}
        currentPlan={wedding.plan}
        weddingId={wedding.id}
        initialTargetPlan={upgradeTargetPlan}
        isSecondWedding={Boolean(wedding.parentWeddingId) && wedding.plan === "free"}
        onClose={() => setUpgradeModalOpen(false)}
        onSuccess={() => {
          showToast("Nâng cấp gói thành công!", "success");
          loadWedding();
        }}
      />
    )}
  </div>
);
}
