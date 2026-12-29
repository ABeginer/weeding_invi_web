"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertCircle,
  CalendarHeart,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Lock,
  MessageSquareShare,
  Music,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { getPlanLabel, getPlanLimits } from "@/config/plans";
import {
  buildInviteShareMessage,
  buildZaloDirectUrl,
} from "@/config/share-templates";
import {
  TRIAL_EXPIRED_GUEST_ADD_MESSAGE,
  TRIAL_GUEST_LIMIT_MESSAGE,
  TRIAL_MAX_GUESTS,
} from "@/lib/server/trial";
import {
  ApiError,
  buildGuestLink,
  bulkAssignTable,
  bulkSetGuestsSent,
  deleteGuest,
  deleteGuests,
  getStats,
  listGifts,
  listGuests,
  listGuestsPage,
  setGuestEvents,
  updateGuest,
} from "@/lib/api";
import {
  buildGuestExportRows,
  downloadGuestsCsv,
} from "@/lib/export-guests-csv";
import type {
  Guest,
  GuestStatus,
  Stats,
  WeddingEvent,
  WeddingPlan,
} from "@/lib/types";
import { cn, formatDateTimeVi, formatWeddingDateParts } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SentBadge, StatusBadge, ViewCountBadge } from "./StatusBadge";

const AddGuestDialog = dynamic(
  () => import("./AddGuestDialog").then((m) => m.AddGuestDialog),
  { ssr: false },
);
const BulkImportDialog = dynamic(
  () => import("./BulkImportDialog").then((m) => m.BulkImportDialog),
  { ssr: false },
);
const VipFeatureModal = dynamic(
  () => import("./VipFeatureModal").then((m) => m.VipFeatureModal),
  { ssr: false },
);

export type QuickFilter =
  | "all"
  | "unsent"
  | "sent"
  | "opened"
  | "unopened"
  | "accepted"
  | "pending"
  | "declined"
  | "veg"
  | "unassigned"
  | "checkedIn";

interface GuestTableProps {
  weddingId: string;
  plan: WeddingPlan;
  isTrial?: boolean;
  isTrialExpired?: boolean;
  onRequestUpgrade?: () => void;
  events: WeddingEvent[];
  mealMode?: "meat" | "veg" | "both";
  onMealModeChange?: (mode: "meat" | "veg" | "both") => void;
  onGuestsChanged?: () => void;
  initialFilter?: QuickFilter;
  initialEventId?: string;
}

// TODO: Persist 'is_sent' and 'sent_at' column directly in Supabase guests table when migration is applied.
const SENT_STORAGE_KEY_PREFIX = "inviwedd_sent_guests_";

function getSentGuestIds(weddingId: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(`${SENT_STORAGE_KEY_PREFIX}${weddingId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSentGuestIds(weddingId: string, ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${SENT_STORAGE_KEY_PREFIX}${weddingId}`,
      JSON.stringify(Array.from(ids)),
    );
  } catch { }
}

function getRelationshipLabel(
  group?: Guest["relationshipGroup"],
  groupLabel?: string | null,
): string | null {
  if (groupLabel && groupLabel.trim()) return groupLabel.trim();
  if (!group) return null;
  switch (group) {
    case "elder":
      return "Khách quý / Người lớn";
    case "family":
      return "Gia đình";
    case "close_friend":
      return "Bạn thân";
    case "peer_formal":
      return "Anh/Chị · Đồng nghiệp";
    default:
      return null;
  }
}

export function GuestTable({
  weddingId,
  plan,
  isTrial = false,
  isTrialExpired = false,
  onRequestUpgrade,
  events,
  mealMode = "meat",
  onMealModeChange,
  onGuestsChanged,
  initialFilter,
  initialEventId,
}: GuestTableProps) {
  const { showToast } = useToast();
  const [guests, setGuests] = React.useState<Guest[]>([]);
  const [stats, setStats] = React.useState<Stats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Pagination & Search
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [filterTab, setFilterTab] = React.useState<QuickFilter>(
    initialFilter ?? "all",
  );
  const [selectedEventId, setSelectedEventId] = React.useState<string>(
    initialEventId ?? "all",
  );
  const [sideFilter, setSideFilter] = React.useState<"all" | "groom" | "bride" | "both">("all");
  const [viewMode, setViewMode] = React.useState<"list" | "tables">("list");
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [serverSummary, setServerSummary] = React.useState<{
    total: number;
    accepted: number;
    declined: number;
    pending: number;
    sent: number;
    unsent: number;
    opened?: number;
    unopened?: number;
    veg: number;
    unassigned: number;
    checkedIn: number;
    byEvent: Record<string, number>;
  } | null>(null);

  React.useEffect(() => {
    if (initialFilter !== undefined) {
      setFilterTab(initialFilter);
    }
  }, [initialFilter]);

  React.useEffect(() => {
    if (initialEventId !== undefined) {
      setSelectedEventId(initialEventId);
    }
  }, [initialEventId]);

  // Sent status tracking in localStorage (with DB migration TODO)
  const [sentGuestIds, setSentGuestIds] = React.useState<Set<string>>(() =>
    getSentGuestIds(weddingId),
  );

  // First-time "Copy lời mời" guidance tooltip
  const [showCopyInviteHint, setShowCopyInviteHint] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = window.localStorage.getItem("inviwedd_seen_copy_invite_hint") === "1";
    if (!seen) {
      setShowCopyInviteHint(true);
    }
  }, []);

  const dismissCopyInviteHint = React.useCallback(() => {
    setShowCopyInviteHint(false);
    try {
      window.localStorage.setItem("inviwedd_seen_copy_invite_hint", "1");
    } catch { }
  }, []);

  // Dialog states
  const [addOpen, setAddOpen] = React.useState(false);
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [copiedInviteId, setCopiedInviteId] = React.useState<string | null>(null);

  // Edit dialog state
  const [allGuestNames, setAllGuestNames] = React.useState<string[]>([]);
  const [editingGuest, setEditingGuest] = React.useState<Guest | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [editRelationship, setEditRelationship] = React.useState<
    NonNullable<Guest["relationshipGroup"]> | ""
  >("");
  const [editCustomPronounHost, setEditCustomPronounHost] = React.useState("");
  const [editCustomPronounGuest, setEditCustomPronounGuest] = React.useState("");
  const [showEditCustomPronouns, setShowEditCustomPronouns] = React.useState(false);
  const [editStatus, setEditStatus] = React.useState<GuestStatus>("pending");
  const [editPlusOnes, setEditPlusOnes] = React.useState<number>(0);
  const [editTableNumber, setEditTableNumber] = React.useState("");
  const [editDiet, setEditDiet] = React.useState<
    NonNullable<Guest["dietaryPreference"]> | ""
  >("");
  const [exporting, setExporting] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);
  const [savingEdit, setSavingEdit] = React.useState(false);

  // VIP feature modal state
  const [vipModalOpen, setVipModalOpen] = React.useState(false);

  // Inline table assignment state
  const [editingTableGuestId, setEditingTableGuestId] = React.useState<string | null>(null);
  const [inlineTableValue, setInlineTableValue] = React.useState("");

  // Bulk table assignment state
  const [bulkTableValue, setBulkTableValue] = React.useState("");
  const [bulkAssigningTable, setBulkAssigningTable] = React.useState(false);

  // Assign events dialog state
  const [assigningGuest, setAssigningGuest] = React.useState<Guest | null>(null);
  const [selectedEventIds, setSelectedEventIds] = React.useState<string[]>([]);
  const [assignError, setAssignError] = React.useState<string | null>(null);
  const [savingAssign, setSavingAssign] = React.useState(false);

  // Bulk actions state
  const [selectedGuestIds, setSelectedGuestIds] = React.useState<string[]>([]);
  const [bulkAssignOpen, setBulkAssignOpen] = React.useState(false);
  const [bulkEventIds, setBulkEventIds] = React.useState<string[]>([]);
  const [bulkAssignError, setBulkAssignError] = React.useState<string | null>(null);
  const [savingBulkAssign, setSavingBulkAssign] = React.useState(false);

  const [deletingGuest, setDeletingGuest] = React.useState<Guest | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);
  const [bulkDeleting, setBulkDeleting] = React.useState(false);

  // Load guests & stats
  const loadGuests = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paged, statsData] = await Promise.all([
        listGuestsPage(weddingId, {
          page,
          pageSize: 50,
          q: debouncedSearch,
          filter: filterTab,
          eventId: selectedEventId,
          side: sideFilter,
        }),
        getStats(weddingId).catch(() => null),
      ]);

      setGuests(paged.items);
      setAllGuestNames(paged.allGuestNames ?? paged.items.map((g) => g.name));
      setTotal(paged.total);
      setTotalPages(paged.totalPages);
      if (paged.summary) setServerSummary(paged.summary);
      // Hợp nhất trạng thái Đã gửi từ DB với localStorage
      const dbSentIds = paged.items.filter((g) => g.isSent).map((g) => g.id);
      if (dbSentIds.length > 0) {
        setSentGuestIds((prev) => {
          const merged = new Set(prev);
          for (const id of dbSentIds) merged.add(id);
          return merged;
        });
      }
      if (statsData) setStats(statsData);
      if (page > paged.totalPages) setPage(paged.totalPages);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.assign("/auth/login");
        return;
      }
      setError(
        err instanceof Error ? err.message : "Không thể tải danh sách khách mời.",
      );
    } finally {
      setLoading(false);
    }
  }, [weddingId, page, debouncedSearch, filterTab, selectedEventId, sideFilter]);

  React.useEffect(() => {
    loadGuests();
  }, [loadGuests]);

  // Synchronize localStorage sent IDs on weddingId change
  React.useEffect(() => {
    setSentGuestIds(getSentGuestIds(weddingId));
  }, [weddingId]);

  // Search debounce
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const eventMap = React.useMemo(
    () => new Map(events.map((evt) => [evt.id, evt])),
    [events],
  );

  const limits = getPlanLimits(plan);
  const guestLimit = isTrial && plan === "free" ? TRIAL_MAX_GUESTS : limits.guests;
  const reachedGuestLimit =
    isTrialExpired || (guestLimit !== null && !loading && total >= guestLimit);

  // Toggle Sent Status manually & persist directly to Supabase (with rollback on error)
  const toggleSentStatus = React.useCallback(
    (guestId: string, guestName?: string) => {
      let nextSent = false;
      setSentGuestIds((prev) => {
        const next = new Set(prev);
        const wasSent = next.has(guestId);
        nextSent = !wasSent;
        if (wasSent) {
          next.delete(guestId);
          showToast(
            `Đã chuyển ${guestName ? `"${guestName}"` : "khách"} về "Chưa gửi"`,
            "info",
          );
        } else {
          next.add(guestId);
          showToast(
            `Đã đánh dấu ${guestName ? `"${guestName}"` : "khách"} là "Đã gửi"`,
            "success",
          );
        }
        saveSentGuestIds(weddingId, next);
        return next;
      });
      setGuests((prev) =>
        prev.map((g) => (g.id === guestId ? { ...g, isSent: nextSent } : g)),
      );
      void updateGuest(weddingId, guestId, { isSent: nextSent }).catch(() => {
        const revertSent = !nextSent;
        setSentGuestIds((prev) => {
          const next = new Set(prev);
          if (revertSent) next.add(guestId);
          else next.delete(guestId);
          saveSentGuestIds(weddingId, next);
          return next;
        });
        setGuests((prev) =>
          prev.map((g) => (g.id === guestId ? { ...g, isSent: revertSent } : g)),
        );
        showToast(
          "Không thể lưu trạng thái gửi thiệp lên máy chủ. Đã hoàn tác, vui lòng thử lại.",
          "error",
        );
      });
    },
    [showToast, weddingId],
  );

  // 1-Tap Copy Invitation & Link + Auto-mark Sent
  const handleCopyInvite = async (guest: Guest) => {
    dismissCopyInviteHint();
    const url = buildGuestLink(guest.slug);
    const message = buildInviteShareMessage(guest.name, url, {
      relationshipGroup: guest.relationshipGroup,
      customPronounHost: guest.customPronounHost,
      customPronounGuest: guest.customPronounGuest,
    });

    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = message;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    const wasSent = guest.isSent || sentGuestIds.has(guest.id);
    if (!wasSent) {
      setSentGuestIds((prev) => {
        const next = new Set(prev);
        next.add(guest.id);
        saveSentGuestIds(weddingId, next);
        return next;
      });
      setGuests((prev) =>
        prev.map((g) => (g.id === guest.id ? { ...g, isSent: true } : g)),
      );
      void updateGuest(weddingId, guest.id, { isSent: true }).catch(() => {
        setSentGuestIds((prev) => {
          const next = new Set(prev);
          next.delete(guest.id);
          saveSentGuestIds(weddingId, next);
          return next;
        });
        setGuests((prev) =>
          prev.map((g) => (g.id === guest.id ? { ...g, isSent: false } : g)),
        );
        showToast(
          "Không thể đồng bộ trạng thái \"Đã gửi\" lên máy chủ. Vui lòng thử lại.",
          "error",
        );
      });
    }

    setCopiedInviteId(guest.id);
    window.setTimeout(() => {
      setCopiedInviteId((prev) => (prev === guest.id ? null : prev));
    }, 2000);

    showToast(
      wasSent
        ? `Đã sao chép lời mời cho "${guest.name}"`
        : `Đã sao chép lời mời và đánh dấu "Đã gửi" cho "${guest.name}"`,
      "success",
      !wasSent
        ? {
          label: "Hoàn tác",
          onClick: () => {
            setSentGuestIds((prev) => {
              const next = new Set(prev);
              next.delete(guest.id);
              saveSentGuestIds(weddingId, next);
              return next;
            });
            setGuests((prev) =>
              prev.map((g) => (g.id === guest.id ? { ...g, isSent: false } : g)),
            );
            void updateGuest(weddingId, guest.id, { isSent: false }).catch(() => {
              setSentGuestIds((prev) => {
                const next = new Set(prev);
                next.add(guest.id);
                saveSentGuestIds(weddingId, next);
                return next;
              });
              setGuests((prev) =>
                prev.map((g) => (g.id === guest.id ? { ...g, isSent: true } : g)),
              );
              showToast(
                "Không thể hoàn tác trạng thái gửi lên máy chủ. Vui lòng thử lại.",
                "error",
              );
            });
            showToast(`Đã hoàn tác: chuyển "${guest.name}" về Chưa gửi`, "info");
          },
        }
        : undefined,
    );
  };

  // Copy raw URL only
  const handleCopyLink = async (guest: Guest) => {
    const url = buildGuestLink(guest.slug);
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
    setCopiedId(guest.id);
    showToast(`Đã sao chép liên kết thiệp cho "${guest.name}"`, "info");
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === guest.id ? null : prev));
    }, 1800);
  };

  // Bulk mark sent/unsent & persist to DB (with rollback on error)
  const handleBulkMarkSent = (markAsSent: boolean) => {
    if (selectedGuestIds.length === 0) return;
    const idsSnapshot = [...selectedGuestIds];
    const idSet = new Set(idsSnapshot);
    const prevSentSnapshot = new Map<string, boolean>();
    for (const g of guests) {
      if (idSet.has(g.id)) {
        prevSentSnapshot.set(g.id, Boolean(g.isSent || sentGuestIds.has(g.id)));
      }
    }
    setSentGuestIds((prev) => {
      const next = new Set(prev);
      for (const id of idsSnapshot) {
        if (markAsSent) next.add(id);
        else next.delete(id);
      }
      saveSentGuestIds(weddingId, next);
      return next;
    });
    setGuests((prev) =>
      prev.map((g) => (idSet.has(g.id) ? { ...g, isSent: markAsSent } : g)),
    );
    void bulkSetGuestsSent(weddingId, idsSnapshot, markAsSent).catch(() => {
      setSentGuestIds((prev) => {
        const next = new Set(prev);
        for (const id of idsSnapshot) {
          if (prevSentSnapshot.get(id)) next.add(id);
          else next.delete(id);
        }
        saveSentGuestIds(weddingId, next);
        return next;
      });
      setGuests((prev) =>
        prev.map((g) =>
          idSet.has(g.id) ? { ...g, isSent: Boolean(prevSentSnapshot.get(g.id)) } : g,
        ),
      );
      showToast(
        "Không thể lưu trạng thái gửi hàng loạt lên máy chủ. Đã hoàn tác, vui lòng thử lại.",
        "error",
      );
    });
    showToast(
      `Đã đánh dấu ${idsSnapshot.length} khách mời là "${markAsSent ? "Đã gửi" : "Chưa gửi"}"`,
      "success",
    );
    setSelectedGuestIds([]);
  };

  // Filter guests by ceremony/event first (Tier 1)
  const eventFilteredGuests = React.useMemo(() => {
    if (selectedEventId === "all") return guests;
    return guests.filter(
      (g) => !g.eventIds || g.eventIds.length === 0 || g.eventIds.includes(selectedEventId),
    );
  }, [guests, selectedEventId]);

  // Dynamic counts within selected ceremony (Tier 2)
  const filterCounts = React.useMemo(() => {
    let sent = 0;
    let unsent = 0;
    let opened = 0;
    let unopened = 0;
    let accepted = 0;
    let pending = 0;
    let declined = 0;
    let veg = 0;
    let unassigned = 0;
    let checkedIn = 0;

    for (const g of eventFilteredGuests) {
      const isSent = sentGuestIds.has(g.id);
      if (isSent) sent++;
      else unsent++;

      if ((g.viewCount ?? 0) > 0) opened++;
      else unopened++;

      if (g.status === "accepted") accepted++;
      else if (g.status === "declined") declined++;
      else pending++;

      if (g.diet === "veg" || g.dietaryPreference === "vegetarian") {
        veg++;
      }
      if (g.status !== "declined" && (!g.tableNumber || !g.tableNumber.trim())) {
        unassigned++;
      }
      if (g.checkedInAt) {
        checkedIn++;
      }
    }

    return {
      total: eventFilteredGuests.length,
      sent,
      unsent,
      opened,
      unopened,
      accepted,
      pending,
      declined,
      veg,
      unassigned,
      checkedIn,
    };
  }, [eventFilteredGuests, sentGuestIds]);

  // Combined Tier 1 + Tier 2 + Search client-side filtering
  const filteredGuests = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return eventFilteredGuests.filter((g) => {
      if (q) {
        const matchName = g.name.toLowerCase().includes(q);
        const matchTable = (g.tableNumber ?? "").toLowerCase().includes(q);
        const matchSong = (g.songRequest ?? "").toLowerCase().includes(q);
        if (!matchName && !matchTable && !matchSong) return false;
      }

      const isSent = sentGuestIds.has(g.id);
      if (filterTab === "unsent") return !isSent;
      if (filterTab === "sent") return isSent;
      if (filterTab === "opened") return (g.viewCount ?? 0) > 0;
      if (filterTab === "unopened") return (g.viewCount ?? 0) === 0;
      if (filterTab === "accepted") return g.status === "accepted";
      if (filterTab === "pending") return g.status === "pending";
      if (filterTab === "declined") return g.status === "declined";
      if (filterTab === "veg") {
        return (
          g.diet === "veg" ||
          g.dietaryPreference === "vegetarian"
        );
      }
      if (filterTab === "unassigned") {
        return g.status !== "declined" && (!g.tableNumber || !g.tableNumber.trim());
      }
      if (filterTab === "checkedIn") {
        return Boolean(g.checkedInAt);
      }
      return true;
    });
  }, [eventFilteredGuests, search, filterTab, sentGuestIds]);

  const isFiltered =
    selectedEventId !== "all" || filterTab !== "all" || search.trim().length > 0;

  const handleResetAllFilters = () => {
    setSelectedEventId("all");
    setFilterTab("all");
    setSearch("");
  };

  const getFilterTabLabel = (tab: QuickFilter): string => {
    switch (tab) {
      case "unsent": return "Chưa gửi";
      case "sent": return "Đã gửi";
      case "opened": return "Đã xem";
      case "unopened": return "Chưa xem";
      case "accepted": return "Đã xác nhận";
      case "pending": return "Chờ phản hồi";
      case "declined": return "Từ chối";
      case "veg": return "Ăn chay";
      case "unassigned": return "Chưa xếp bàn";
      case "checkedIn": return "Đã đến";
      default: return "";
    }
  };

  const selectedEventName = React.useMemo(() => {
    if (selectedEventId === "all") return null;
    return eventMap.get(selectedEventId)?.title ?? "Lễ đã chọn";
  }, [selectedEventId, eventMap]);

  const pillCounts = React.useMemo(() => {
    if (serverSummary && selectedEventId === "all" && sideFilter === "all") {
      return {
        total: serverSummary.total,
        sent: Math.max(serverSummary.sent, Math.min(sentGuestIds.size, serverSummary.total)),
        unsent: Math.max(
          0,
          serverSummary.total -
          Math.max(serverSummary.sent, Math.min(sentGuestIds.size, serverSummary.total)),
        ),
        opened: serverSummary.opened ?? filterCounts.opened,
        unopened: serverSummary.unopened ?? filterCounts.unopened,
        accepted: serverSummary.accepted,
        pending: serverSummary.pending,
        declined: serverSummary.declined,
        veg: serverSummary.veg,
        unassigned: serverSummary.unassigned,
        checkedIn: serverSummary.checkedIn,
      };
    }
    if (selectedEventId === "all") {
      const tot = stats?.total ?? filterCounts.total;
      const s = Math.min(sentGuestIds.size, tot);
      return {
        total: tot,
        sent: s,
        unsent: Math.max(0, tot - s),
        opened: filterCounts.opened,
        unopened: filterCounts.unopened,
        accepted: stats?.accepted ?? filterCounts.accepted,
        pending: stats?.pending ?? filterCounts.pending,
        declined: stats?.declined ?? filterCounts.declined,
        veg: stats?.vegCount ?? filterCounts.veg,
        unassigned: filterCounts.unassigned,
        checkedIn: filterCounts.checkedIn,
      };
    }
    return filterCounts;
  }, [serverSummary, selectedEventId, sideFilter, stats, filterCounts, sentGuestIds.size]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      let exportSourceGuests: Guest[];
      if (isFiltered || sideFilter !== "all") {
        const allFiltered = await listGuestsPage(weddingId, {
          page: 1,
          q: debouncedSearch,
          filter: filterTab,
          eventId: selectedEventId,
          side: sideFilter,
          exportAll: true,
        });
        exportSourceGuests = allFiltered.items;
      } else {
        exportSourceGuests = await listGuests(weddingId);
      }
      let gifts: Awaited<ReturnType<typeof listGifts>>["items"] = [];
      if (plan !== "free") {
        try {
          gifts = (await listGifts(weddingId)).items;
        } catch {
          gifts = [];
        }
      }
      const rows = buildGuestExportRows(exportSourceGuests, {
        origin: window.location.origin,
        gifts,
      });
      const fileSuffix = isFiltered ? "loc" : "tat-ca";
      downloadGuestsCsv(
        rows,
        `khach-moi-${fileSuffix}-${new Date().toISOString().slice(0, 10)}.csv`,
      );
      showToast(
        `Đã xuất ${rows.length} khách mời ${isFiltered ? "(theo bộ lọc) " : ""}ra file Excel (.csv)`,
        "success",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không xuất được danh sách.",
        "error",
      );
    } finally {
      setExporting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedGuestIds.length === filteredGuests.length) {
      setSelectedGuestIds([]);
    } else {
      setSelectedGuestIds(filteredGuests.map((g) => g.id));
    }
  };

  const toggleSelectGuest = (guestId: string) => {
    setSelectedGuestIds((prev) =>
      prev.includes(guestId) ? prev.filter((id) => id !== guestId) : [...prev, guestId],
    );
  };

  const openBulkAssignModal = () => {
    setBulkEventIds([]);
    setBulkAssignError(null);
    setBulkAssignOpen(true);
  };

  const toggleBulkEventSelection = (eventId: string) => {
    setBulkEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId],
    );
  };

  const handleSaveBulkAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedGuestIds.length === 0) return;
    setBulkAssignError(null);
    setSavingBulkAssign(true);
    try {
      await Promise.all(
        selectedGuestIds.map((guestId) =>
          setGuestEvents(weddingId, guestId, bulkEventIds),
        ),
      );
      setGuests((prev) =>
        prev.map((g) =>
          selectedGuestIds.includes(g.id) ? { ...g, eventIds: bulkEventIds } : g,
        ),
      );
      showToast(
        `Đã gán buổi lễ cho ${selectedGuestIds.length} khách mời đã chọn`,
        "success",
      );
      setBulkAssignOpen(false);
      setSelectedGuestIds([]);
      onGuestsChanged?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setBulkAssignOpen(false);
        window.location.assign("/auth/login");
        return;
      }
      setBulkAssignError(
        err instanceof Error ? err.message : "Không thể gán buổi lễ cho khách.",
      );
    } finally {
      setSavingBulkAssign(false);
    }
  };

  const openEditDialog = (guest: Guest) => {
    setEditingGuest(guest);
    setEditName(guest.name);
    setEditPhone(guest.phone ?? "");
    setEditRelationship(guest.relationshipGroup ?? "");
    setEditCustomPronounHost(guest.customPronounHost ?? "");
    setEditCustomPronounGuest(guest.customPronounGuest ?? "");
    setShowEditCustomPronouns(
      Boolean(guest.customPronounHost || guest.customPronounGuest),
    );
    setEditStatus(guest.status ?? "pending");
    setEditPlusOnes(guest.plusOnes ?? 0);
    setEditTableNumber(guest.tableNumber ?? "");
    setEditDiet(guest.dietaryPreference ?? "");
    setEditError(null);
  };

  const openAssignDialog = (guest: Guest) => {
    const validIds = (guest.eventIds ?? []).filter((id) => eventMap.has(id));
    setAssigningGuest(guest);
    setSelectedEventIds(validIds);
    setAssignError(null);
  };

  const toggleEventSelection = (eventId: string) => {
    setSelectedEventIds((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId],
    );
  };

  const handleSaveAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningGuest) return;
    setAssignError(null);
    setSavingAssign(true);
    try {
      const res = await setGuestEvents(
        weddingId,
        assigningGuest.id,
        selectedEventIds,
      );
      setGuests((prev) =>
        prev.map((item) =>
          item.id === assigningGuest.id ? { ...item, eventIds: res.eventIds } : item,
        ),
      );
      showToast(
        res.eventIds.length > 0
          ? `Đã cập nhật lễ mời cho "${assigningGuest.name}"`
          : `"${assigningGuest.name}" sẽ xem tất cả các lễ`,
        "success",
      );
      setAssigningGuest(null);
      onGuestsChanged?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAssigningGuest(null);
        window.location.assign("/auth/login");
        return;
      }
      setAssignError(
        err instanceof Error ? err.message : "Không thể cập nhật lễ mời cho khách.",
      );
    } finally {
      setSavingAssign(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGuest) return;
    setEditError(null);

    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError("Vui lòng nhập tên khách mời.");
      return;
    }

    setSavingEdit(true);
    try {
      const clampedPlusOnes = Math.max(0, Math.min(20, Math.floor(Number(editPlusOnes) || 0)));
      const updated = await updateGuest(weddingId, editingGuest.id, {
        name: trimmed,
        phone: editPhone.trim() || null,
        relationshipGroup: editRelationship || null,
        customPronounHost: editCustomPronounHost.trim() || null,
        customPronounGuest: editCustomPronounGuest.trim() || null,
        status: editStatus,
        plusOnes: editStatus === "declined" ? 0 : clampedPlusOnes,
        tableNumber: editTableNumber.trim() || null,
        dietaryPreference: editDiet || null,
      });
      setGuests((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? { ...updated, eventIds: updated.eventIds ?? item.eventIds }
            : item,
        ),
      );
      showToast("Đã cập nhật thông tin khách mời", "success");
      setEditingGuest(null);
      onGuestsChanged?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setEditingGuest(null);
        window.location.assign("/auth/login");
        return;
      }
      setEditError(
        err instanceof Error ? err.message : "Không thể cập nhật khách mời.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStartEditTable = (guest: Guest) => {
    if (plan !== "vip") {
      setVipModalOpen(true);
      return;
    }
    setEditingTableGuestId(guest.id);
    setInlineTableValue(guest.tableNumber ?? "");
  };

  const handleSaveInlineTable = async (guest: Guest) => {
    if (editingTableGuestId !== guest.id) return;
    const trimmed = inlineTableValue.trim() || null;
    const previousTable = guest.tableNumber ?? null;
    setEditingTableGuestId(null);

    if (trimmed === previousTable) return;

    // Optimistic local state update
    setGuests((prev) =>
      prev.map((g) => (g.id === guest.id ? { ...g, tableNumber: trimmed } : g)),
    );

    try {
      await updateGuest(weddingId, guest.id, {
        name: guest.name,
        tableNumber: trimmed,
      });
      showToast(
        trimmed
          ? `Đã xếp "${guest.name}" vào ${trimmed}`
          : `Đã hủy xếp bàn cho "${guest.name}"`,
        "success",
      );
      onGuestsChanged?.();
    } catch (err) {
      // Rollback on error
      setGuests((prev) =>
        prev.map((g) =>
          g.id === guest.id ? { ...g, tableNumber: previousTable } : g,
        ),
      );
      showToast(
        err instanceof Error ? err.message : "Không thể cập nhật số bàn.",
        "error",
      );
    }
  };

  const handleApplyBulkTable = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (selectedGuestIds.length === 0) return;
    if (plan !== "vip") {
      setVipModalOpen(true);
      return;
    }
    const trimmed = bulkTableValue.trim() || null;
    setBulkAssigningTable(true);

    const originalGuests = [...guests];
    setGuests((prev) =>
      prev.map((g) =>
        selectedGuestIds.includes(g.id) ? { ...g, tableNumber: trimmed } : g,
      ),
    );

    try {
      await bulkAssignTable(weddingId, selectedGuestIds, trimmed);
      showToast(
        trimmed
          ? `Đã xếp ${selectedGuestIds.length} khách vào "${trimmed}"`
          : `Đã xóa số bàn cho ${selectedGuestIds.length} khách`,
        "success",
      );
      setSelectedGuestIds([]);
      setBulkTableValue("");
      onGuestsChanged?.();
    } catch (err) {
      setGuests(originalGuests);
      showToast(
        err instanceof Error ? err.message : "Không thể gán số bàn hàng loạt.",
        "error",
      );
    } finally {
      setBulkAssigningTable(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingGuest) return;
    setDeleting(true);
    try {
      await deleteGuest(weddingId, deletingGuest.id);
      setGuests((prev) => prev.filter((item) => item.id !== deletingGuest.id));
      setTotal((prev) => Math.max(0, prev - 1));
      showToast(`Đã xóa khách mời "${deletingGuest.name}"`, "success");
      setDeletingGuest(null);
      onGuestsChanged?.();
      if (guests.length <= 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        void loadGuests();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setDeletingGuest(null);
        window.location.assign("/auth/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "Không thể xóa khách mời.",
        "error",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedGuestIds.length === 0) return;
    const ids = selectedGuestIds;
    setBulkDeleting(true);
    try {
      const { deleted } = await deleteGuests(weddingId, ids);
      setGuests((prev) => prev.filter((item) => !ids.includes(item.id)));
      setTotal((prev) => Math.max(0, prev - deleted));
      setSelectedGuestIds([]);
      setBulkDeleteOpen(false);
      showToast(`Đã xóa ${deleted} khách mời`, "success");
      onGuestsChanged?.();
      if (guests.length <= deleted && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        void loadGuests();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setBulkDeleteOpen(false);
        window.location.assign("/auth/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "Không thể xóa khách mời.",
        "error",
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  // Derived KPI numbers
  const firstUnsentGuestId = React.useMemo(() => {
    return filteredGuests.find((g) => !sentGuestIds.has(g.id))?.id;
  }, [filteredGuests, sentGuestIds]);

  const totalCount = stats?.total ?? total;
  const sentCount = Math.min(sentGuestIds.size, totalCount);
  const unsentCount = Math.max(0, totalCount - sentCount);
  const unassignedCount = React.useMemo(
    () =>
      guests.filter(
        (g) => g.status !== "declined" && (!g.tableNumber || !g.tableNumber.trim()),
      ).length,
    [guests],
  );
  const checkedInCount = React.useMemo(
    () => guests.filter((g) => Boolean(g.checkedInAt)).length,
    [guests],
  );
  const sentPercent = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;
  const acceptedCount = stats?.accepted ?? 0;
  const acceptedHeadcount = stats?.acceptedHeadcount ?? stats?.accepted ?? 0;
  const pendingCount = stats?.pending ?? 0;
  const declinedCount = stats?.declined ?? 0;
  const meatCount = stats?.meatCount ?? 0;
  const vegCount = stats?.vegCount ?? 0;

  const getResolvedEvents = React.useCallback(
    (guest: Guest): WeddingEvent[] => {
      const ids = guest.eventIds ?? [];
      return ids
        .map((id) => eventMap.get(id))
        .filter((evt): evt is WeddingEvent => Boolean(evt));
    },
    [eventMap],
  );

  return (
    <div className="space-y-6 text-[#1F1D1A]">
      {/* A. Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#1F1D1A] sm:text-3xl">
            Quản lý khách mời
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655E] sm:text-sm">
            {guestLimit !== null
              ? isTrial && plan === "free"
                ? `Đang sử dụng ${total}/${guestLimit} khách mời (Bản dùng thử Standard).`
                : `Đang sử dụng ${total}/${guestLimit} khách mời (Gói ${getPlanLabel(plan)}).`
              : `Tổng cộng ${total} khách mời trên hệ thống.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            disabled={reachedGuestLimit}
            className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7A2021] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#5E141B] disabled:opacity-50 sm:flex-initial sm:px-5 lg:bg-[#7A1C24]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Thêm khách</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            disabled={reachedGuestLimit}
            title="Nhập danh sách từ Excel"
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E2D7] bg-white px-3 py-2 text-xs font-semibold text-[#1F1D1A] shadow-2xs transition-colors hover:border-[#B6965E] hover:bg-[#FAF8F5] disabled:opacity-50 sm:px-4"
          >
            <Upload className="h-3.5 w-3.5 text-[#B6965E]" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">Excel</span>
            <span className="hidden sm:inline"> (Nhập)</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={total === 0 || exporting}
            title="Xuất danh sách ra CSV"
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E2D7] bg-white px-3 py-2 text-xs font-semibold text-[#1F1D1A] shadow-2xs transition-colors hover:border-[#B6965E] hover:bg-[#FAF8F5] disabled:opacity-50 sm:px-4"
          >
            <Download className="h-3.5 w-3.5 text-[#6B655E]" aria-hidden="true" />
            <span>
              {exporting
                ? "Xuất..."
                : isFiltered
                  ? `CSV (${filteredGuests.length})`
                  : "CSV"}
            </span>
          </button>
        </div>
      </div>

      {reachedGuestLimit && (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-2xl border border-[#C8AD7F]/60 bg-[#FAF3E3] px-4 py-3 text-xs text-[#4A3720] sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="leading-relaxed">
            {isTrialExpired
              ? TRIAL_EXPIRED_GUEST_ADD_MESSAGE
              : isTrial
                ? TRIAL_GUEST_LIMIT_MESSAGE
                : `Gói Miễn phí hỗ trợ tối đa ${guestLimit} khách mời. Nâng cấp gói Standard (159.000đ) để tạo không giới hạn khách mời.`}
          </p>
          {onRequestUpgrade && (
            <button
              type="button"
              onClick={onRequestUpgrade}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#7A1C24] px-3.5 text-[11px] font-semibold text-white transition hover:bg-[#5E141B]"
            >
              Nâng cấp Standard ngay
            </button>
          )}
        </div>
      )}

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4 lg:gap-3">
        {/* Card 1: Tổng khách mời & Tiến độ gửi */}
        <div className="min-w-0 rounded-2xl border border-[#E8E2D9] bg-white p-3 sm:p-4 lg:border-[#E8E2D7] lg:p-3.5 lg:shadow-none shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6B655E] lg:text-xs">Tổng khách mời</span>
            <Users className="h-3.5 w-3.5 text-[#7A1C24] lg:h-4 lg:w-4" />
          </div>
          <div className="my-1 lg:my-1">
            <span className="font-serif text-xl font-semibold text-[#1F1D1A] sm:text-2xl lg:text-2xl">
              {totalCount}
            </span>
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] text-[#6B655E]">
              <span>Đã gửi {sentCount}/{totalCount}</span>
              <span className="font-semibold text-[#2F6F4E]">{sentPercent}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FAF8F5] border border-[#E8E2D9]">
              <div
                className="h-full rounded-full bg-[#2F6F4E] transition-all duration-500"
                style={{ width: `${sentPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Đã xác nhận tham dự */}
        <div className="min-w-0 rounded-2xl border border-[#E8E2D9] bg-white p-3 sm:p-4 lg:border-[#E8E2D7] lg:p-3.5 lg:shadow-none shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-[#6B655E] lg:text-xs">Đã xác nhận</span>
            <CheckCheck className="h-3.5 w-3.5 text-[#2F6F4E] lg:h-4 lg:w-4" />
          </div>
          <div className="my-1 lg:my-1">
            <span className="font-serif text-xl font-semibold text-[#2F6F4E] sm:text-2xl lg:text-2xl">
              {acceptedCount}
            </span>
            <span className="ml-1 text-[11px] text-[#6B655E] lg:text-xs">khách</span>
          </div>
          <div className="text-[11px] text-[#6B655E]">
            {acceptedHeadcount > acceptedCount ? (
              <span>+{acceptedHeadcount - acceptedCount} đi cùng · <strong className="font-semibold text-[#1F1D1A]">{acceptedHeadcount} người</strong></span>
            ) : (
              <span>Tổng <strong className="font-semibold text-[#1F1D1A]">{acceptedHeadcount} người</strong> tham dự</span>
            )}
          </div>
        </div>

        {/* Card 3: Chờ phản hồi / Từ chối */}
        <div className="rounded-2xl border border-[#E8E2D9] bg-white p-3 sm:p-4 lg:border-[#E8E2D7] lg:p-3.5 lg:shadow-none shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6B655E] lg:text-xs">Chờ / Từ chối</span>
            <Clock className="h-3.5 w-3.5 text-[#8A6D3B] lg:h-4 lg:w-4" />
          </div>
          <div className="my-1 flex items-baseline gap-1.5 lg:my-1 lg:gap-2">
            <span className="font-serif text-xl font-semibold text-[#8A6D3B] sm:text-2xl lg:text-2xl">
              {pendingCount}
            </span>
            <span className="text-[11px] text-[#6B655E] lg:text-xs">chờ</span>
            <span className="text-[#E8E2D9]" aria-hidden="true">/</span>
            <span className="font-serif text-lg font-semibold text-[#9E3B3B] sm:text-xl lg:text-2xl">
              {declinedCount}
            </span>
            <span className="text-[11px] text-[#6B655E] lg:text-xs">từ chối</span>
          </div>
          <p className="text-[11px] text-[#6B655E]">
            {declinedCount > 0 ? "Đã cập nhật bàn tiệc" : "Chưa có từ chối"}
          </p>
        </div>

        {/* Card 4: Thực đơn tiệc */}
        <div className="rounded-2xl border border-[#E8E2D9] bg-white p-3 sm:p-4 lg:border-[#E8E2D7] lg:p-3.5 lg:shadow-none shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6B655E] lg:text-xs">Thực đơn tiệc</span>
            <Utensils className="h-3.5 w-3.5 text-[#B89B72] lg:h-4 lg:w-4" />
          </div>
          <div className="my-1 flex items-baseline gap-1.5 lg:my-1 lg:gap-2">
            <span className="font-serif text-xl font-semibold text-[#1F1D1A] sm:text-2xl lg:text-2xl">
              {meatCount}
            </span>
            <span className="text-[11px] font-medium text-[#6B655E] lg:text-xs">Mặn</span>
            <span className="text-[#E8E2D9]" aria-hidden="true">·</span>
            <span className="font-serif text-xl font-semibold text-[#2F6F4E] sm:text-2xl lg:text-2xl">
              {vegCount}
            </span>
            <span className="text-[11px] font-medium text-[#2F6F4E] lg:text-xs">Chay</span>
          </div>
          <div className="flex items-center justify-between gap-1 text-[11px] text-[#6B655E]">
            <span className="hidden sm:inline">Khẩu phần cỗ</span>
            {onMealModeChange ? (
              <select
                value={mealMode}
                onChange={(e) => onMealModeChange(e.target.value as "meat" | "veg" | "both")}
                className="w-full cursor-pointer rounded-lg border border-[#E8E2D9] bg-[#FAF8F5] px-2 py-0.5 text-base font-semibold text-[#1F1D1A] outline-none transition-colors hover:border-[#7A1C24] focus:border-[#7A1C24] sm:w-auto lg:text-xs"
                title="Thay đổi thực đơn tiệc cưới"
              >
                <option value="both">Mặn &amp; Chay</option>
                <option value="meat">Chỉ ăn mặn</option>
                <option value="veg">Chỉ ăn chay</option>
              </select>
            ) : (
              <span className="font-medium text-[#1F1D1A]">
                {mealMode === "both" ? "Mặn & Chay" : mealMode === "veg" ? "Chỉ ăn chay" : "Ăn mặn"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* B1. Desktop Compact Filter Toolbar (>= 1024px) */}
      <div className="hidden lg:block sticky top-14 z-20 rounded-2xl border border-[#E8E2D7] bg-white p-3.5 space-y-3">
        {/* Row 1: Primary Toolbar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {/* Search input */}
            <div className="relative flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8275]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên khách, SĐT, số bàn..."
                className="h-9 w-full rounded-xl border border-[#E8E2D7] bg-[#FAF8F5] pr-8 pl-9 text-xs text-[#1F1D1A] placeholder:text-[#8C8275] outline-none transition-colors focus:border-[#7A2021] focus:bg-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-1 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#6B655E] hover:bg-[#EFECE6] hover:text-[#1F1D1A]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Select 1: Bên mời */}
            <div className="relative">
              <select
                aria-label="Lọc bên mời"
                value={sideFilter}
                onChange={(e) => {
                  setSideFilter(e.target.value as "all" | "groom" | "bride" | "both");
                  setPage(1);
                }}
                className="h-9 cursor-pointer appearance-none rounded-xl border border-[#E8E2D7] bg-white pr-8 pl-3 text-xs font-medium text-[#1F1D1A] outline-none transition-colors hover:border-[#B6965E] focus:border-[#7A2021]"
              >
                <option value="all">Bên mời: Tất cả</option>
                <option value="groom">Bên mời: Nhà trai</option>
                <option value="bride">Bên mời: Nhà gái</option>
                <option value="both">Bên mời: Chung</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]"
                aria-hidden="true"
              />
            </div>

            {/* Select 2: Trạng thái gửi */}
            <div className="relative">
              <select
                aria-label="Lọc trạng thái gửi"
                value={
                  filterTab === "unsent" ||
                    filterTab === "sent" ||
                    filterTab === "opened" ||
                    filterTab === "unopened"
                    ? filterTab
                    : "all"
                }
                onChange={(e) => setFilterTab(e.target.value as QuickFilter)}
                className="h-9 cursor-pointer appearance-none rounded-xl border border-[#E8E2D7] bg-white pr-8 pl-3 text-xs font-medium text-[#1F1D1A] outline-none transition-colors hover:border-[#B6965E] focus:border-[#7A2021]"
              >
                <option value="all">Trạng thái gửi: Tất cả</option>
                <option value="unsent">Chưa gửi ({pillCounts.unsent})</option>
                <option value="sent">Đã gửi ({pillCounts.sent})</option>
                <option value="opened">Đã xem ({pillCounts.opened})</option>
                <option value="unopened">Chưa xem ({pillCounts.unopened})</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]"
                aria-hidden="true"
              />
            </div>

            {/* Select 3: RSVP & Bàn tiệc */}
            <div className="relative">
              <select
                aria-label="Lọc RSVP và bàn tiệc"
                value={
                  filterTab === "accepted" ||
                    filterTab === "pending" ||
                    filterTab === "declined" ||
                    filterTab === "veg" ||
                    filterTab === "unassigned" ||
                    filterTab === "checkedIn"
                    ? filterTab
                    : "all"
                }
                onChange={(e) => setFilterTab(e.target.value as QuickFilter)}
                className="h-9 cursor-pointer appearance-none rounded-xl border border-[#E8E2D7] bg-white pr-8 pl-3 text-xs font-medium text-[#1F1D1A] outline-none transition-colors hover:border-[#B6965E] focus:border-[#7A2021]"
              >
                <option value="all">RSVP &amp; Bàn tiệc: Tất cả</option>
                <option value="accepted">Đã xác nhận ({pillCounts.accepted})</option>
                <option value="pending">Chờ phản hồi ({pillCounts.pending})</option>
                <option value="declined">Từ chối ({pillCounts.declined})</option>
                <option value="veg">Ăn chay ({pillCounts.veg})</option>
                <option value="unassigned">Chưa xếp bàn ({pillCounts.unassigned})</option>
                <option value="checkedIn">Đã đến ({pillCounts.checkedIn})</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]"
                aria-hidden="true"
              />
            </div>

            {events.length > 1 && (
              <div className="relative">
                <select
                  aria-label="Lọc theo buổi lễ"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="h-9 max-w-[170px] cursor-pointer appearance-none rounded-xl border border-[#E8E2D7] bg-white pr-8 pl-3 text-xs font-medium text-[#1F1D1A] outline-none transition-colors hover:border-[#B6965E] focus:border-[#7A2021]"
                >
                  <option value="all">Lễ: Tất cả ({events.length})</option>
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>

          <div className="shrink-0 text-xs text-[#6B655E]">
            Hiển thị <strong className="text-[#1F1D1A]">{filteredGuests.length}</strong> / {totalCount} khách
          </div>
        </div>

        {/* Row 2: Quick Segmented Tabs + View Switcher */}
        <div className="flex items-center justify-between gap-3 border-t border-[#EFECE6] pt-2.5">
          <div className="inline-flex items-center rounded-xl border border-[#E8E2D7] bg-[#FAF8F5] p-0.5 text-xs">
            {(
              [
                { id: "all", label: "Tất cả", count: pillCounts.total },
                { id: "unsent", label: "Chưa gửi", count: pillCounts.unsent },
                { id: "accepted", label: "Đã xác nhận", count: pillCounts.accepted },
                { id: "pending", label: "Chờ phản hồi", count: pillCounts.pending },
                { id: "declined", label: "Từ chối", count: pillCounts.declined },
              ] as const
            ).map((tab) => {
              const active = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors",
                    active
                      ? "bg-white font-semibold text-[#7A2021] shadow-2xs"
                      : "text-[#6B655E] hover:text-[#1F1D1A]",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                      active ? "bg-[#7A2021]/10 text-[#7A2021]" : "bg-black/5 text-[#6B655E]",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {isFiltered && (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7A2021] hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
            <div className="inline-flex rounded-xl border border-[#E8E2D7] bg-[#FAF8F5] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-1.5 font-medium transition-colors",
                  viewMode === "list"
                    ? "bg-white font-semibold text-[#1F1D1A] shadow-2xs"
                    : "text-[#6B655E] hover:text-[#1F1D1A]",
                )}
              >
                Danh sách
              </button>
              <button
                type="button"
                onClick={() => setViewMode("tables")}
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-1.5 font-medium transition-colors",
                  viewMode === "tables"
                    ? "bg-white font-semibold text-[#7A2021] shadow-2xs"
                    : "text-[#6B655E] hover:text-[#1F1D1A]",
                )}
              >
                Theo bàn tiệc
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* B2. Mobile/Tablet Quick Filter & Search Bar (< 1024px) - Preserved */}
      <div
        className={cn(
          "z-20 rounded-2xl border border-[#E8E2D9] bg-white p-3 sm:p-4 shadow-xs sm:backdrop-blur-md space-y-2.5 sm:space-y-3 lg:hidden",
          mobileFiltersOpen ? "relative sm:sticky sm:top-14" : "sticky top-14",
        )}
      >
        <div className="flex items-center gap-2 sm:justify-between">
          {/* Search input */}
          <div className="relative flex-1 sm:w-80 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên khách, SĐT, số bàn..."
              className="h-10 w-full rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] pr-10 pl-10 text-base text-[#1F1D1A] placeholder:text-[#6B655E]/70 outline-none transition-colors focus:border-[#7A1C24] focus:bg-white focus:ring-1 focus:ring-[#7A1C24] lg:text-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute top-1/2 right-1 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#6B655E] hover:bg-[#E8E2D9]/50 hover:text-[#1F1D1A]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={cn(
              "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors sm:hidden",
              mobileFiltersOpen || filterTab !== "all" || selectedEventId !== "all" || sideFilter !== "all"
                ? "border-[#7A1C24] bg-[#7A1C24] text-white"
                : "border-[#E8E2D9] bg-[#FAF8F5] text-[#1F1D1A]",
            )}
          >
            <span>Bộ lọc</span>
            {(filterTab !== "all" || selectedEventId !== "all" || sideFilter !== "all") && (
              <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[10px]">
                {[filterTab !== "all", selectedEventId !== "all", sideFilter !== "all"].filter(Boolean).length}
              </span>
            )}
          </button>

          <div className="text-xs text-[#6B655E] hidden sm:block">
            Hiển thị <strong className="text-[#1F1D1A]">{filteredGuests.length}</strong> / {totalCount} khách
          </div>
        </div>

        <div className={cn("space-y-2.5", mobileFiltersOpen ? "block" : "hidden sm:block")}>
          {/* Bộ lọc Bên mời (Nhà trai / Nhà gái) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#8C827A] uppercase tracking-wider mr-1">
              Bên mời:
            </span>
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "groom", label: "Nhà trai" },
                { id: "bride", label: "Nhà gái" },
                { id: "both", label: "Chung" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSideFilter(opt.id);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center rounded-full px-2.5 py-1 text-[11px] font-medium transition-all",
                  sideFilter === opt.id
                    ? "bg-[#7A1C24] text-white font-semibold"
                    : "border border-[#E8E2D9] bg-[#FAF8F5] text-[#6B655E] hover:border-[#7A1C24]/30",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Tier 1: Ceremony / Event Filter (Shown when wedding has > 1 event) */}
          {events.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:gap-2">
              <div className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#8C827A] uppercase tracking-wider mr-1">
                <CalendarHeart className="h-3.5 w-3.5 text-[#B89B72]" />
                <span>Lễ:</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventId("all")}
                className={cn(
                  "inline-flex cursor-pointer shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  selectedEventId === "all"
                    ? "bg-[#7A1C24] text-white shadow-xs font-semibold"
                    : "border border-[#E8E2D9] bg-white text-[#6B655E] hover:border-[#7A1C24]/30 hover:text-[#1F1D1A]",
                )}
              >
                <span>Tất cả lễ</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                    selectedEventId === "all"
                      ? "bg-white/20 text-white font-bold"
                      : "bg-black/5 text-[#6B655E]",
                  )}
                >
                  {events.length}
                </span>
              </button>
              {events.map((evt) => {
                const isSelected = selectedEventId === evt.id;
                const countForEvent = guests.filter(
                  (g) => !g.eventIds || g.eventIds.length === 0 || g.eventIds.includes(evt.id),
                ).length;
                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => setSelectedEventId(evt.id)}
                    className={cn(
                      "inline-flex cursor-pointer shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                      isSelected
                        ? "bg-[#7A1C24] text-white shadow-xs font-semibold"
                        : "border border-[#E8E2D9] bg-white text-[#6B655E] hover:border-[#7A1C24]/30 hover:text-[#1F1D1A]",
                    )}
                  >
                    <span>{evt.title}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                        isSelected
                          ? "bg-white/20 text-white font-bold"
                          : "bg-black/5 text-[#6B655E]",
                      )}
                    >
                      {countForEvent}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tier 2: Quick Filter Pills (Wrapping layout - 100% visible on Desktop without scrolling) */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setFilterTab("all")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "all"
                  ? "bg-[#1F1D1A] text-[#FAF8F5] shadow-xs"
                  : "border border-[#E8E2D9] bg-[#FAF8F5] text-[#6B655E] hover:border-[#1F1D1A]/30",
              )}
            >
              <span>Tất cả</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("unsent")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "unsent"
                  ? "bg-[#8A6D3B] text-white shadow-xs font-semibold"
                  : "border border-[#E8DAC0] bg-[#FAF3E3] text-[#8A6D3B] hover:bg-[#f5e9d0]",
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#8A6D3B] animate-pulse" />
              <span>Chưa gửi</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] font-bold tabular-nums">
                {pillCounts.unsent}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("sent")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "sent"
                  ? "bg-[#2F6F4E] text-white shadow-xs font-semibold"
                  : "border border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E] hover:bg-[#d8ece0]",
              )}
            >
              <span>Đã gửi</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.sent}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("opened")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "opened"
                  ? "bg-[#2F6F4E] text-white shadow-xs font-semibold"
                  : "border border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E] hover:bg-[#d8ece0]",
              )}
            >
              <span>Đã xem</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.opened}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("unopened")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "unopened"
                  ? "bg-[#57524C] text-white shadow-xs font-semibold"
                  : "border border-[#E8E2D9] bg-[#F5F2ED] text-[#57524C] hover:bg-[#ebe6de]",
              )}
            >
              <span>Chưa xem</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.unopened}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("accepted")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "accepted"
                  ? "bg-[#1F1D1A] text-[#FAF8F5] shadow-xs"
                  : "border border-[#E8E2D9] bg-[#FAF8F5] text-[#6B655E] hover:border-[#1F1D1A]/30",
              )}
            >
              <span>Đã xác nhận</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.accepted}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("pending")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "pending"
                  ? "bg-[#1F1D1A] text-[#FAF8F5] shadow-xs"
                  : "border border-[#E8E2D9] bg-[#FAF8F5] text-[#6B655E] hover:border-[#1F1D1A]/30",
              )}
            >
              <span>Chờ phản hồi</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.pending}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("declined")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "declined"
                  ? "bg-[#9E3B3B] text-white shadow-xs"
                  : "border border-[#ECCFCF] bg-[#FBEFEF] text-[#9E3B3B] hover:bg-[#f6dfdf]",
              )}
            >
              <span>Từ chối</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px] tabular-nums">
                {pillCounts.declined}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("veg")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "veg"
                  ? "bg-[#2F6F4E] text-white shadow-xs"
                  : "border border-[#E8E2D9] bg-[#FAF8F5] text-[#6B655E] hover:border-[#1F1D1A]/30",
              )}
            >
              <span>Ăn chay</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px]">
                {pillCounts.veg}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("unassigned")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "unassigned"
                  ? "bg-[#7A1C24] text-white shadow-xs font-semibold"
                  : "border border-[#E8E2D9] bg-[#FAF8F5] text-[#6B655E] hover:border-[#7A1C24]/30",
              )}
            >
              <span>Chưa xếp bàn</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px]">
                {pillCounts.unassigned}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab("checkedIn")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                filterTab === "checkedIn"
                  ? "bg-[#2F6F4E] text-white shadow-xs font-semibold"
                  : "border border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E] hover:bg-[#d8ece0]",
              )}
            >
              <Check className="h-3 w-3" />
              <span>Đã đến</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px]">
                {pillCounts.checkedIn}
              </span>
            </button>
          </div>
        </div>

        {/* Tier 3: Active Filter Summary & Reset Bar */}
        {isFiltered && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B89B72]/30 bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#6B655E] animate-in fade-in">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-[#1F1D1A]">
                Hiển thị <strong>{filteredGuests.length}</strong> khách
              </span>
              {selectedEventName && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#7A1C24]/10 px-2 py-0.5 font-medium text-[#7A1C24]">
                    <CalendarHeart className="h-3 w-3" />
                    {selectedEventName}
                  </span>
                </>
              )}
              {filterTab !== "all" && (
                <>
                  <span>·</span>
                  <span className="rounded-md bg-[#1F1D1A]/10 px-2 py-0.5 font-medium text-[#1F1D1A]">
                    {getFilterTabLabel(filterTab)}
                  </span>
                </>
              )}
              {search.trim() && (
                <>
                  <span>·</span>
                  <span className="rounded-md bg-black/5 px-2 py-0.5 font-medium text-[#1F1D1A]">
                    &ldquo;{search.trim()}&rdquo;
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handleResetAllFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#7A1C24] hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              <span>Xóa bộ lọc</span>
            </button>
          </div>
        )}
      </div>

      {/* Bulk Action Bar (When selected) */}
      {selectedGuestIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#B89B72]/50 bg-[#F4EFEA] px-4 py-3 shadow-sm animate-in fade-in">
          <span className="text-xs font-semibold text-[#1F1D1A]">
            Đã chọn <strong>{selectedGuestIds.length}</strong> khách mời
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkMarkSent(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#BBDBC9] bg-[#ECF5F0] px-3 py-1 text-xs font-semibold text-[#2F6F4E] hover:bg-[#d8ece0]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Đánh dấu đã gửi</span>
            </button>
            <button
              type="button"
              onClick={() => handleBulkMarkSent(false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E8DAC0] bg-[#FAF3E3] px-3 py-1 text-xs font-semibold text-[#8A6D3B] hover:bg-[#f5e9d0]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Đánh dấu chưa gửi</span>
            </button>
            <button
              type="button"
              onClick={openBulkAssignModal}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E8E2D9] bg-white px-3 py-1 text-xs font-medium text-[#1F1D1A] hover:bg-[#FAF8F5]"
            >
              <CalendarHeart className="h-3.5 w-3.5 text-[#B89B72]" />
              <span>Gán buổi lễ</span>
            </button>

            {/* Gán số bàn hàng loạt */}
            {plan !== "vip" ? (
              <button
                type="button"
                onClick={() => setVipModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#B89B72]/40 bg-[#FAF8F5] px-3 py-1 text-xs font-semibold text-[#8A6D3B] hover:border-[#7A1C24] hover:text-[#7A1C24]"
              >
                <Lock className="h-3 w-3 text-[#B89B72]" />
                <span>Xếp bàn · Pro</span>
              </button>
            ) : (
              <form
                onSubmit={handleApplyBulkTable}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D9] bg-white px-2.5 py-1 shadow-2xs"
              >
                <span className="text-[11px] font-medium text-[#6B655E]">Gán vào bàn:</span>
                <input
                  type="text"
                  value={bulkTableValue}
                  onChange={(e) => setBulkTableValue(e.target.value)}
                  placeholder="Bàn 08..."
                  className="h-6 w-24 bg-transparent text-base text-[#1F1D1A] outline-none placeholder:text-[#6B655E]/60 lg:h-5 lg:w-20 lg:text-xs"
                />
                <button
                  type="submit"
                  disabled={bulkAssigningTable || !bulkTableValue.trim()}
                  className="cursor-pointer rounded-full bg-[#7A1C24] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#5E141B] disabled:opacity-40"
                >
                  {bulkAssigningTable ? "..." : "Áp dụng"}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#ECCFCF] bg-[#FBEFEF] px-3 py-1 text-xs font-medium text-[#9E3B3B] hover:bg-[#f6dfdf]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Xóa</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedGuestIds([])}
              className="cursor-pointer text-xs text-[#6B655E] underline underline-offset-2 hover:text-[#1F1D1A]"
            >
              Bỏ chọn
            </button>
          </div>
        </div>
      )}

      {/* Chuyển chế độ xem Danh sách / Sơ đồ bàn tiệc (< 1024px) */}
      {!loading && !error && filteredGuests.length > 0 && (
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <div className="inline-flex rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] p-1 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1 font-medium transition-colors",
                viewMode === "list"
                  ? "bg-white text-[#1F1D1A] shadow-2xs font-semibold"
                  : "text-[#6B655E] hover:text-[#1F1D1A]",
              )}
            >
              Danh sách
            </button>
            <button
              type="button"
              onClick={() => setViewMode("tables")}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1 font-medium transition-colors",
                viewMode === "tables"
                  ? "bg-white text-[#7A1C24] shadow-2xs font-semibold"
                  : "text-[#6B655E] hover:text-[#1F1D1A]",
              )}
            >
              Theo bàn tiệc
            </button>
          </div>
          {viewMode === "tables" && (
            <span className="text-[11px] text-[#6B655E]">
              Mặc định 10 ghế/bàn (đã tính cả người đi cùng)
            </span>
          )}
        </div>
      )}

      {/* Chế độ xem gom theo Bàn tiệc */}
      {!loading && !error && filteredGuests.length > 0 && viewMode === "tables" ? (
        (() => {
          const map = new Map<string, Guest[]>();
          for (const g of filteredGuests) {
            const key = g.tableNumber?.trim() || "__unassigned__";
            const arr = map.get(key) ?? [];
            arr.push(g);
            map.set(key, arr);
          }
          const entries = Array.from(map.entries()).sort(([a], [b]) => {
            if (a === "__unassigned__") return 1;
            if (b === "__unassigned__") return -1;
            return a.localeCompare(b, "vi", { numeric: true });
          });
          return (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map(([tableKey, tableGuests]) => {
                const isUnassigned = tableKey === "__unassigned__";
                const seats = tableGuests.reduce(
                  (sum, g) => sum + 1 + Math.max(0, g.plusOnes ?? 0),
                  0,
                );
                const overCapacity = !isUnassigned && seats > 10;
                return (
                  <div
                    key={tableKey}
                    className={cn(
                      "rounded-2xl border bg-white p-4 shadow-2xs space-y-2.5",
                      overCapacity
                        ? "border-rose-300 bg-rose-50/30"
                        : "border-[#E8E2D9]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#E8E2D9] pb-2">
                      <h4 className="text-sm font-semibold text-[#1F1D1A]">
                        {isUnassigned ? "Chưa xếp bàn" : tableKey}
                      </h4>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                          overCapacity
                            ? "bg-rose-100 text-rose-800"
                            : isUnassigned
                              ? "bg-[#FAF3E3] text-[#8A6D3B]"
                              : "bg-[#ECF5F0] text-[#2F6F4E]",
                        )}
                      >
                        {isUnassigned ? `${seats} người` : `${seats}/10 ghế`}
                      </span>
                    </div>
                    {overCapacity && (
                      <p className="text-[11px] font-medium text-rose-700">
                        Vượt quá 10 ghế tiêu chuẩn ({seats - 10} người).
                      </p>
                    )}
                    <ul className="space-y-1.5 text-xs">
                      {tableGuests.map((g) => (
                        <li
                          key={g.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF8F5] px-2.5 py-1.5"
                        >
                          <span className="truncate font-medium text-[#1F1D1A]">
                            {g.name}
                            {(g.plusOnes ?? 0) > 0 && (
                              <span className="ml-1 text-[10px] text-[#6B655E]">
                                (+{g.plusOnes})
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditDialog(g)}
                            className="shrink-0 cursor-pointer text-[11px] font-medium text-[#7A1C24] hover:underline"
                          >
                            Đổi bàn
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          );
        })()
      ) : loading ? (
        <div className="space-y-3 rounded-2xl border border-[#E8E2D9] bg-white p-6 shadow-2xs">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-800">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <p className="mt-2 text-sm font-medium">{error}</p>
          <button
            type="button"
            onClick={loadGuests}
            className="mt-4 rounded-full border border-rose-300 bg-white px-4 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50"
          >
            Thử lại
          </button>
        </div>
      ) : filteredGuests.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E2D9] bg-white p-12 text-center shadow-2xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF8F5] text-[#7A1C24] border border-[#E8E2D9]">
            <Users className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-serif text-2xl font-normal text-[#1F1D1A]">
            {isFiltered
              ? "Không có khách mời nào khớp với bộ lọc"
              : "Chưa có khách mời nào trong danh sách"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#6B655E]">
            {isFiltered
              ? "Hãy thử tìm kiếm với từ khóa khác hoặc xóa bớt tiêu chí lọc."
              : "Thêm từng khách hoặc nhập file Excel để Inviwedd tạo thiệp kèm xưng hô riêng biệt."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {isFiltered ? (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="cursor-pointer rounded-full bg-[#1F1D1A] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#151412]"
              >
                Xem tất cả khách
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="rounded-full border border-[#E8E2D9] bg-white px-5 py-2 text-xs font-semibold text-[#1F1D1A] shadow-2xs hover:bg-[#FAF8F5]"
                >
                  Nhập file Excel
                </button>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="rounded-full bg-[#7A1C24] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#5E141B]"
                >
                  + Thêm khách đầu tiên
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* D. Desktop View (Table on Desktop) */}
          <div className="hidden md:block overflow-hidden rounded-2xl border border-[#E8E2D7] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFECE6] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-wider text-[#6B655E]">
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={
                          filteredGuests.length > 0 &&
                          selectedGuestIds.length === filteredGuests.length
                        }
                        onChange={toggleSelectAll}
                        aria-label="Chọn tất cả khách"
                        className="h-4 w-4 rounded border-[#E8E2D9] accent-[#7A1C24]"
                      />
                    </th>
                    <th className="px-3 py-3 font-semibold">Khách mời &amp; Vai vế</th>
                    <th className="px-3 py-3 font-semibold">Gửi thiệp</th>
                    <th className="px-3 py-3 font-semibold">RSVP &amp; Bàn tiệc</th>
                    <th className="px-3 py-3 font-semibold">Lễ mời</th>
                    <th className="sticky right-0 z-10 border-l border-[#EFECE6] bg-[#FAF8F5] px-4 py-3 text-right font-semibold">
                      Thao tác gửi nhanh
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {filteredGuests.map((guest) => {
                    const isSent = sentGuestIds.has(guest.id);
                    const isInviteCopied = copiedInviteId === guest.id;
                    const isCopied = copiedId === guest.id;
                    const relLabel = getRelationshipLabel(guest.relationshipGroup, guest.groupLabel);
                    const plusOnes = typeof guest.plusOnes === "number" ? guest.plusOnes : 0;
                    const isVeg =
                      guest.diet === "veg" ||
                      guest.dietaryPreference === "vegetarian";

                    return (
                      <tr
                        key={guest.id}
                        className={cn(
                          "transition-colors group",
                          isSent
                            ? "bg-[#FAF8F5]/40 hover:bg-[#FAF8F5]/80"
                            : "bg-white hover:bg-[#FAF8F5]/80",
                        )}
                      >
                        {/* Checkbox */}
                        <td className="w-10 px-4 py-3.5 align-middle">
                          <input
                            type="checkbox"
                            checked={selectedGuestIds.includes(guest.id)}
                            onChange={() => toggleSelectGuest(guest.id)}
                            aria-label={`Chọn ${guest.name}`}
                            className="h-4 w-4 rounded border-[#E8E2D9] accent-[#7A1C24]"
                          />
                        </td>

                        {/* Guest name & relationship */}
                        <td className="min-w-[160px] px-3 py-3.5 align-middle">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-semibold text-sm text-[#1F1D1A]"
                              title={guest.name}
                            >
                              {guest.name}
                            </span>
                            {relLabel && (
                              <span className="rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#6B655E]">
                                {relLabel}
                              </span>
                            )}
                          </div>
                          {guest.phone && (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B655E] tabular-nums">
                              <Phone className="h-2.5 w-2.5 shrink-0 text-[#B89B72]" aria-hidden="true" />
                              <span>{guest.phone}</span>
                            </p>
                          )}
                          {guest.songRequest && (
                            <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-[#6B655E]">
                              🎵 {guest.songRequest}
                            </p>
                          )}
                        </td>

                        {/* Sent status & view count badges */}
                        <td className="whitespace-nowrap px-3 py-3.5 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <SentBadge
                              isSent={isSent}
                              onClick={() => toggleSentStatus(guest.id, guest.name)}
                            />
                            <ViewCountBadge viewCount={guest.viewCount} />
                          </div>
                        </td>

                        {/* RSVP & Table */}
                        <td className="whitespace-nowrap px-3 py-3.5 align-middle">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={guest.status} />
                            {plusOnes > 0 && (
                              <span className="rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#1F1D1A]">
                                +{plusOnes} người
                              </span>
                            )}
                            {guest.status === "accepted" && (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-medium border",
                                  isVeg
                                    ? "border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E]"
                                    : "border-[#E8E2D9] bg-white text-[#6B655E]",
                                )}
                              >
                                {isVeg ? "Chay" : "Mặn"}
                              </span>
                            )}
                            {guest.checkedInAt && (
                              <span
                                title="Khách đã check-in tại sảnh cưới"
                                className="inline-flex items-center gap-0.5 rounded-full border border-[#BBDBC9] bg-[#ECF5F0] px-2 py-0.5 text-[10px] font-semibold text-[#2F6F4E]"
                              >
                                <Check className="h-2.5 w-2.5" />
                                <span>Đã đến</span>
                              </span>
                            )}
                            {editingTableGuestId === guest.id ? (
                              <div className="inline-flex items-center gap-1">
                                <input
                                  autoFocus
                                  type="text"
                                  value={inlineTableValue}
                                  onChange={(e) => setInlineTableValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSaveInlineTable(guest);
                                    if (e.key === "Escape") setEditingTableGuestId(null);
                                  }}
                                  onBlur={() => handleSaveInlineTable(guest)}
                                  placeholder="Số bàn..."
                                  className="h-6 w-20 rounded border border-[#7A1C24] bg-white px-1.5 text-[11px] font-medium text-[#1F1D1A] outline-none shadow-xs"
                                />
                              </div>
                            ) : guest.tableNumber ? (
                              <button
                                type="button"
                                onClick={() => handleStartEditTable(guest)}
                                title="Nhấn để đổi bàn"
                                className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-[#B89B72]/40 bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#B89B72] hover:border-[#7A1C24] hover:text-[#7A1C24]"
                              >
                                <span className="tabular-nums">📍 {guest.tableNumber}</span>
                              </button>
                            ) : guest.status === "declined" ? null : plan !== "vip" ? (
                              <button
                                type="button"
                                onClick={() => setVipModalOpen(true)}
                                title="Xếp bàn & mã QR check-in (Dành riêng cho gói Pro)"
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#B89B72]/30 bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#8A6D3B] hover:border-[#7A1C24] hover:text-[#7A1C24]"
                              >
                                <Lock className="h-2.5 w-2.5 text-[#B89B72]" />
                                <span>Xếp bàn · Pro</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStartEditTable(guest)}
                                title="Nhấn để xếp bàn nhanh"
                                className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-dashed border-[#E8E2D9] bg-white px-2 py-0.5 text-[10px] text-[#6B655E] hover:border-[#7A1C24] hover:text-[#7A1C24]"
                              >
                                <span>+ Xếp bàn</span>
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Ceremony Assignment */}
                        <td className="px-3 py-3.5 align-middle">
                          <button
                            type="button"
                            onClick={() => openAssignDialog(guest)}
                            className="inline-flex max-w-[180px] cursor-pointer flex-wrap items-center gap-1 rounded-lg border border-transparent p-1 text-left transition-colors hover:border-[#E8E2D9] hover:bg-white"
                          >
                            {getResolvedEvents(guest).length === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#E8E2D9] bg-[#FAF8F5] px-2 py-0.5 text-[10px] text-[#6B655E]">
                                <CalendarHeart className="h-3 w-3" />
                                <span>Tất cả lễ</span>
                              </span>
                            ) : (
                              getResolvedEvents(guest).map((evt) => (
                                <span
                                  key={evt.id}
                                  className="truncate rounded-full border border-[#B89B72]/40 bg-[#F4EFEA] px-2 py-0.5 text-[10px] font-medium text-[#1F1D1A]"
                                >
                                  {evt.title}
                                </span>
                              ))
                            )}
                          </button>
                        </td>

                        {/* Primary Action Button (1-Tap Copy) + Secondary Icons */}
                        <td className="sticky right-0 z-10 border-l border-[#EFECE6] bg-inherit px-4 py-3.5 text-right align-middle">
                          <div className="relative flex items-center justify-end gap-1.5">
                            {/* First-Time "Copy lời mời" Floating Tooltip */}
                            {showCopyInviteHint && guest.id === firstUnsentGuestId && (
                              <div
                                role="tooltip"
                                className="absolute -top-10 right-0 z-50 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1F1D1A] px-3.5 py-1.5 text-xs text-[#FAF8F5] shadow-lg backdrop-blur-xs"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-[#B89B72]" aria-hidden="true" />
                                <span>Bấm để copy sẵn lời mời đúng vai vế + link Zalo</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    dismissCopyInviteHint();
                                  }}
                                  className="ml-1 cursor-pointer rounded-full p-0.5 text-[#FAF8F5]/60 hover:text-white"
                                  aria-label="Đóng gợi ý"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                                <span
                                  aria-hidden="true"
                                  className="absolute -bottom-1 right-8 h-0 w-0 border-x-4 border-x-transparent border-t-4 border-t-[#1F1D1A]"
                                />
                              </div>
                            )}

                            {/* 1-Tap Copy & Auto-mark sent */}
                            <button
                              type="button"
                              onClick={() => handleCopyInvite(guest)}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-2xs transition-all whitespace-nowrap",
                                isInviteCopied
                                  ? "border border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E]"
                                  : isSent
                                    ? "border border-[#E8E2D9] bg-white text-[#1F1D1A] hover:border-[#B89B72] hover:bg-[#FAF8F5]"
                                    : "bg-[#7A1C24] text-white hover:bg-[#5E141B]",
                              )}
                            >
                              {isInviteCopied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-[#2F6F4E]" />
                                  <span>✓ Đã copy &amp; Đã gửi</span>
                                </>
                              ) : (
                                <>
                                  <MessageSquareShare className="h-3.5 w-3.5" />
                                  <span>{isSent ? "Copy lại lời mời" : "Copy lời mời"}</span>
                                </>
                              )}
                            </button>

                            {/* 1-Tap Copy & Open Zalo using native anchor so iOS Safari never blocks popup */}
                            {(() => {
                              const zaloUrl = buildZaloDirectUrl(guest.phone);
                              if (!zaloUrl) return null;
                              return (
                                <a
                                  href={zaloUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => void handleCopyInvite(guest)}
                                  title="Sao chép lời mời và mở thẳng khung chat Zalo theo SĐT"
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0068FF]/30 bg-[#0068FF]/8 px-2.5 py-1.5 text-xs font-semibold text-[#0058D6] transition-colors hover:bg-[#0068FF]/15 whitespace-nowrap"
                                >
                                  <Send className="h-3 w-3" aria-hidden="true" />
                                  <span>Mở Zalo</span>
                                </a>
                              );
                            })()}

                            {/* Chỉ copy link */}
                            <button
                              type="button"
                              onClick={() => handleCopyLink(guest)}
                              title={isCopied ? "Đã chép link thiệp" : "Chỉ sao chép liên kết"}
                              aria-label={isCopied ? "Đã chép link thiệp" : `Sao chép đường dẫn thiệp của ${guest.name}`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E8E2D9] bg-white text-[#6B655E] transition-colors hover:border-[#B89B72] hover:bg-[#FAF8F5] hover:text-[#1F1D1A]"
                            >
                              {isCopied ? (
                                <Check className="h-3.5 w-3.5 text-[#2F6F4E]" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>

                            {/* Xem thiệp riêng */}
                            <a
                              href={buildGuestLink(guest.slug)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Xem thiệp riêng của khách này"
                              aria-label={`Xem thiệp riêng của ${guest.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E2D9] bg-white text-[#6B655E] transition-colors hover:border-[#7A1C24] hover:bg-[#FAF8F5] hover:text-[#7A1C24]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>

                            {/* Sửa thông tin */}
                            <button
                              type="button"
                              onClick={() => openEditDialog(guest)}
                              title="Sửa tên / vai vế / số bàn"
                              aria-label={`Sửa thông tin khách ${guest.name}`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E8E2D9] bg-white text-[#6B655E] transition-colors hover:border-[#B89B72] hover:bg-[#FAF8F5] hover:text-[#1F1D1A]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>

                            {/* Xóa khách */}
                            <button
                              type="button"
                              onClick={() => setDeletingGuest(guest)}
                              title="Xóa khách mời"
                              aria-label={`Xóa khách mời ${guest.name}`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECCFCF] bg-white text-[#9E3B3B] transition-colors hover:bg-[#FBEFEF]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* D. Mobile View (Streamlined 3-Row Guest Card on Mobile) */}
          <div className="space-y-2.5 md:hidden">
            {filteredGuests.map((guest) => {
              const isSent = sentGuestIds.has(guest.id);
              const isInviteCopied = copiedInviteId === guest.id;
              const isCopied = copiedId === guest.id;
              const relLabel = getRelationshipLabel(guest.relationshipGroup, guest.groupLabel);
              const plusOnes = typeof guest.plusOnes === "number" ? guest.plusOnes : 0;
              const isVeg =
                guest.diet === "veg" ||
                guest.dietaryPreference === "vegetarian";
              const zaloUrl = buildZaloDirectUrl(guest.phone);

              return (
                <div
                  key={guest.id}
                  className={cn(
                    "rounded-2xl border p-3.5 shadow-2xs transition-all space-y-2.5",
                    isSent
                      ? "border-[#E8E2D7] bg-[#FAF8F5]/75"
                      : "border-[#E8E2D7] bg-white",
                  )}
                >
                  {/* Row 1: Checkbox + Guest Name on left; SentBadge on right */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedGuestIds.includes(guest.id)}
                        onChange={() => toggleSelectGuest(guest.id)}
                        aria-label={`Chọn ${guest.name}`}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#E8E2D9] accent-[#7A2021]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold leading-snug text-[#1F1D1A]">
                          {guest.name}
                        </p>
                        {(relLabel || guest.phone) && (
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B655E]">
                            {relLabel && <span>{relLabel}</span>}
                            {relLabel && guest.phone && <span aria-hidden="true">·</span>}
                            {guest.phone && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Phone className="h-2.5 w-2.5 shrink-0 text-[#B6965E]" aria-hidden="true" />
                                {guest.phone}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      <SentBadge
                        isSent={isSent}
                        onClick={() => toggleSentStatus(guest.id, guest.name)}
                      />
                    </div>
                  </div>

                  {/* Row 2: Compact Metadata Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 border-y border-[#EFECE6] py-2 text-xs">
                    <ViewCountBadge viewCount={guest.viewCount} />
                    <StatusBadge status={guest.status} />
                    {plusOnes > 0 && (
                      <span className="rounded-full border border-[#E8E2D7] bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#1F1D1A]">
                        +{plusOnes} người
                      </span>
                    )}
                    {guest.status === "accepted" && (
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                          isVeg
                            ? "border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E]"
                            : "border-[#E8E2D7] bg-white text-[#6B655E]",
                        )}
                      >
                        {isVeg ? "Ăn Chay" : "Ăn Mặn"}
                      </span>
                    )}
                    {guest.checkedInAt && (
                      <span
                        title="Khách đã check-in tại sảnh cưới"
                        className="inline-flex items-center gap-0.5 rounded-full border border-[#BBDBC9] bg-[#ECF5F0] px-2 py-0.5 text-[10px] font-semibold text-[#2F6F4E]"
                      >
                        <Check className="h-2.5 w-2.5" />
                        <span>Đã đến</span>
                      </span>
                    )}
                    {editingTableGuestId === guest.id ? (
                      <input
                        autoFocus
                        type="text"
                        value={inlineTableValue}
                        onChange={(e) => setInlineTableValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveInlineTable(guest);
                          if (e.key === "Escape") setEditingTableGuestId(null);
                        }}
                        onBlur={() => handleSaveInlineTable(guest)}
                        placeholder="Số bàn..."
                        className="h-7 w-24 rounded border border-[#7A2021] bg-white px-2 text-base text-[#1F1D1A] outline-none shadow-xs"
                      />
                    ) : guest.tableNumber ? (
                      <button
                        type="button"
                        onClick={() => handleStartEditTable(guest)}
                        className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-[#B6965E]/40 bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#8A6D3B] hover:border-[#7A2021] hover:text-[#7A2021]"
                      >
                        <span>📍 {guest.tableNumber}</span>
                      </button>
                    ) : guest.status === "declined" ? null : plan !== "vip" ? (
                      <button
                        type="button"
                        onClick={() => setVipModalOpen(true)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#B6965E]/35 bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#8A6D3B]"
                      >
                        <Lock className="h-2.5 w-2.5 text-[#B6965E]" />
                        <span>Xếp bàn · Pro</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStartEditTable(guest)}
                        className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-dashed border-[#E8E2D7] bg-white px-2 py-0.5 text-[10px] text-[#6B655E] hover:border-[#7A2021] hover:text-[#7A2021]"
                      >
                        + Xếp bàn
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openAssignDialog(guest)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E8E2D7] bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-medium text-[#6B655E] hover:border-[#B6965E]"
                    >
                      <CalendarHeart className="h-2.5 w-2.5 text-[#B6965E]" aria-hidden="true" />
                      <span>
                        {getResolvedEvents(guest).length === 0
                          ? "Tất cả lễ"
                          : `${getResolvedEvents(guest).length} lễ mời`}
                      </span>
                    </button>
                  </div>

                  {/* Row 3: Unified Single-Row Action Bar (No orphan wrapped buttons) */}
                  <div className="relative flex items-center gap-1.5 pt-0.5">
                    {showCopyInviteHint && guest.id === firstUnsentGuestId && (
                      <div
                        role="tooltip"
                        className="absolute -top-12 left-1/2 z-50 flex w-max max-w-[calc(100vw-2.5rem)] -translate-x-1/2 items-center gap-1.5 whitespace-normal rounded-2xl bg-[#1F1D1A] px-3.5 py-1.5 text-center text-xs text-[#FAF8F5] shadow-lg"
                      >
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B89B72]" aria-hidden="true" />
                        <span>Bấm để copy sẵn lời mời đúng vai vế + link Zalo</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dismissCopyInviteHint();
                          }}
                          className="ml-1 shrink-0 cursor-pointer rounded-full p-1 text-[#FAF8F5]/70 hover:text-white"
                          aria-label="Đóng gợi ý"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-0 w-0 border-x-4 border-x-transparent border-t-4 border-t-[#1F1D1A]"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyInvite(guest)}
                      className={cn(
                        "inline-flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold shadow-2xs transition-all",
                        isInviteCopied
                          ? "border border-[#BBDBC9] bg-[#ECF5F0] text-[#2F6F4E]"
                          : isSent
                            ? "border border-[#E8E2D7] bg-[#FAF8F5] text-[#1F1D1A] hover:bg-white"
                            : "bg-[#7A2021] text-white hover:bg-[#5E141B]",
                      )}
                    >
                      {isInviteCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#2F6F4E]" />
                          <span className="truncate">Đã copy</span>
                        </>
                      ) : (
                        <>
                          <MessageSquareShare className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {isSent ? "Copy lại (Zalo)" : "Copy lời mời"}
                          </span>
                        </>
                      )}
                    </button>

                    {zaloUrl && (
                      <a
                        href={zaloUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void handleCopyInvite(guest)}
                        title="Sao chép lời mời và mở Zalo"
                        aria-label={`Copy và mở Zalo cho ${guest.name}`}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#0068FF]/30 bg-[#0068FF]/8 text-[#0058D6] transition-colors hover:bg-[#0068FF]/15"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyLink(guest)}
                      title={isCopied ? "Đã copy link" : "Chỉ copy link"}
                      aria-label={isCopied ? "Đã copy link" : `Chỉ copy link của ${guest.name}`}
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E8E2D7] bg-white text-[#6B655E] transition-colors hover:bg-[#FAF8F5]"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-[#2F6F4E]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <a
                      href={buildGuestLink(guest.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Xem thiệp"
                      aria-label={`Xem thiệp riêng của ${guest.name}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E8E2D7] bg-white text-[#6B655E] transition-colors hover:text-[#7A2021]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => openEditDialog(guest)}
                      title="Sửa"
                      aria-label={`Sửa thông tin khách ${guest.name}`}
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E8E2D7] bg-white text-[#6B655E] transition-colors hover:text-[#1F1D1A]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingGuest(guest)}
                      title="Xóa"
                      aria-label={`Xóa khách mời ${guest.name}`}
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#ECCFCF] bg-white text-[#9E3B3B] transition-colors hover:bg-[#FBEFEF]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E2D9] bg-white px-4 py-3 shadow-2xs">
            <p className="text-xs text-[#6B655E]">
              Trang <strong className="font-semibold text-[#1F1D1A]">{page}</strong> /{" "}
              {totalPages} · {total} khách mời
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="cursor-pointer rounded-full border border-[#E8E2D9] bg-white px-3.5 py-1 text-xs font-medium text-[#1F1D1A] hover:bg-[#FAF8F5] disabled:opacity-40"
              >
                Trang trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                className="cursor-pointer rounded-full border border-[#E8E2D9] bg-white px-3.5 py-1 text-xs font-medium text-[#1F1D1A] hover:bg-[#FAF8F5] disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          </div>
        </>
      )}

      {/* Add Guest Dialog */}
      {addOpen && (
        <AddGuestDialog
          weddingId={weddingId}
          events={events}
          open={addOpen}
          onClose={() => setAddOpen(false)}
          onCreated={(created) => {
            setGuests((prev) => [created, ...prev]);
            setAllGuestNames((prev) => [created.name, ...prev]);
            setTotal((prev) => prev + 1);
            onGuestsChanged?.();
          }}
        />
      )}

      {/* Bulk Import Dialog */}
      {bulkOpen && (
        <BulkImportDialog
          weddingId={weddingId}
          plan={plan}
          isTrial={isTrial}
          currentGuestCount={total}
          existingGuestNames={allGuestNames.length > 0 ? allGuestNames : guests.map((g) => g.name)}
          events={events}
          open={bulkOpen}
          onClose={() => setBulkOpen(false)}
          onCreated={(created) => {
            setGuests((prev) => [...created, ...prev]);
            setAllGuestNames((prev) => [...created.map((g) => g.name), ...prev]);
            setTotal((prev) => prev + created.length);
            onGuestsChanged?.();
          }}
        />
      )}

      {/* Edit Guest Dialog */}
      <Dialog
        open={Boolean(editingGuest)}
        onClose={() => !savingEdit && setEditingGuest(null)}
        title="Sửa thông tin khách mời"
        description="Link thiệp đã tạo cho khách vẫn giữ nguyên; bạn có thể cập nhật tên, SĐT Zalo, trạng thái tham dự, số người đi cùng và thực đơn."
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setEditingGuest(null)}
              disabled={savingEdit}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              form="edit-guest-form"
              variant="primary"
              loading={savingEdit}
            >
              Lưu thay đổi
            </Button>
          </div>
        }
      >
        <form id="edit-guest-form" onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Tên hiển thị trên thiệp"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              error={editError ?? undefined}
              maxLength={100}
              autoFocus
            />

            <Input
              label="Số điện thoại (Zalo)"
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="Ví dụ: 0912345678"
              maxLength={24}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#1F1D1A]">
              Vai vế / cách xưng hô
              <select
                value={editRelationship}
                onChange={(e) =>
                  setEditRelationship(
                    e.target.value as NonNullable<Guest["relationshipGroup"]> | "",
                  )
                }
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E2D9] bg-white px-3 text-base text-[#1F1D1A] outline-none focus:border-[#7A1C24] lg:text-xs"
              >
                <option value="">Tự động (bạn bè/đồng nghiệp)</option>
                <option value="elder">Bề trên / Họ hàng</option>
                <option value="family">Gia đình</option>
                <option value="close_friend">Bạn thân</option>
                <option value="peer_formal">Bạn bè / Đồng nghiệp</option>
              </select>
            </label>

            {plan !== "vip" ? (
              <div>
                <label className="block text-xs font-medium text-[#1F1D1A]">
                  Số bàn tiệc
                </label>
                <div
                  onClick={() => setVipModalOpen(true)}
                  className="mt-1 flex h-10 w-full cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#B89B72]/50 bg-[#FAF8F5] px-3 text-xs text-[#8A6D3B] hover:border-[#7A1C24]"
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-[#B89B72]" />
                    <span>{editTableNumber ? `📍 ${editTableNumber}` : "Chưa xếp bàn"}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#7A1C24]">Mở khóa Pro →</span>
                </div>
              </div>
            ) : (
              <Input
                label="Số bàn tiệc"
                value={editTableNumber}
                onChange={(e) => setEditTableNumber(e.target.value)}
                placeholder="Ví dụ: Bàn 08 - Khu VIP"
                maxLength={40}
              />
            )}
          </div>

          <div className="rounded-xl border border-[#E8E2D9] bg-[#FAF8F5]/70 px-3 py-2.5">
            <button
              type="button"
              onClick={() => setShowEditCustomPronouns((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between text-xs font-medium text-[#1F1D1A]"
            >
              <span>Tùy chỉnh đại từ xưng hô riêng (không bắt buộc)</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-[#6B655E] transition-transform",
                  showEditCustomPronouns && "rotate-180",
                )}
              />
            </button>
            {showEditCustomPronouns && (
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                <Input
                  label="Cách tự xưng (VD: con, cháu, tụi mình)"
                  value={editCustomPronounHost}
                  onChange={(e) => setEditCustomPronounHost(e.target.value)}
                  placeholder="Để trống để dùng tự động"
                  maxLength={32}
                />
                <Input
                  label="Cách gọi khách (VD: cô chú, cậu, anh chị)"
                  value={editCustomPronounGuest}
                  onChange={(e) => setEditCustomPronounGuest(e.target.value)}
                  placeholder="Để trống để dùng tự động"
                  maxLength={32}
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs font-medium text-[#1F1D1A]">
              Trạng thái tham dự
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as GuestStatus)}
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E2D9] bg-white px-3 text-base text-[#1F1D1A] outline-none focus:border-[#7A1C24] lg:text-xs"
              >
                <option value="pending">Chưa phản hồi</option>
                <option value="accepted">Sẽ tham dự</option>
                <option value="declined">Bận / Không đến</option>
              </select>
            </label>

            <Input
              label="Người đi cùng (+)"
              type="number"
              min={0}
              max={20}
              value={String(editStatus === "declined" ? 0 : editPlusOnes)}
              disabled={editStatus === "declined"}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                setEditPlusOnes(Number.isFinite(parsed) ? Math.max(0, Math.min(20, parsed)) : 0);
              }}
            />

            <label className="block text-xs font-medium text-[#1F1D1A]">
              Thực đơn
              <select
                value={editDiet}
                onChange={(e) =>
                  setEditDiet(
                    e.target.value as NonNullable<Guest["dietaryPreference"]> | "",
                  )
                }
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E2D9] bg-white px-3 text-base text-[#1F1D1A] outline-none focus:border-[#7A1C24] lg:text-xs"
              >
                <option value="">Chưa chọn</option>
                <option value="standard">Tiệc mặn</option>
                <option value="vegetarian">Tiệc chay</option>
              </select>
            </label>
          </div>
        </form>
      </Dialog>

      {/* Assign Events Dialog */}
      <Dialog
        open={Boolean(assigningGuest)}
        onClose={() => !savingAssign && setAssigningGuest(null)}
        title={
          assigningGuest
            ? `Các lễ mời cho "${assigningGuest.name}"`
            : "Phân bổ lễ cho khách mời"
        }
        description="Nếu không chọn lễ nào, khách sẽ nhìn thấy tất cả các lễ trên thiệp mời riêng của mình."
      >
        <form onSubmit={handleSaveAssign} className="space-y-4">
          {events.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E8E2D9] px-4 py-5 text-center text-xs text-[#6B655E]">
              Thiệp chưa có lễ nào. Hãy thêm lễ ở mục &ldquo;Lễ &amp; địa điểm&rdquo; trước.
            </p>
          ) : (
            <div className="space-y-2">
              {events.map((evt) => {
                const checked = selectedEventIds.includes(evt.id);
                const dateParts = formatWeddingDateParts(evt.startsAt);
                return (
                  <label
                    key={evt.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                      checked
                        ? "border-[#7A1C24] bg-[#FAF8F5]"
                        : "border-[#E8E2D9] bg-white hover:border-[#B89B72]",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleEventSelection(evt.id)}
                      className="mt-1 h-4 w-4 rounded border-[#E8E2D9] accent-[#7A1C24]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#1F1D1A]">{evt.title}</p>
                      <p className="mt-0.5 text-xs text-[#6B655E]">
                        {dateParts.time} · {dateParts.dotDate} · {evt.venueName}
                      </p>
                    </div>
                  </label>
                );
              })}

              {selectedEventIds.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedEventIds([])}
                    className="cursor-pointer text-xs font-medium text-[#7A1C24] underline underline-offset-4 hover:text-[#5E141B]"
                  >
                    Bỏ chọn tất cả (hiển thị mọi lễ)
                  </button>
                </div>
              )}
            </div>
          )}

          {assignError && (
            <p role="alert" className="text-xs text-rose-600">
              {assignError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setAssigningGuest(null)}
              disabled={savingAssign}
            >
              Hủy
            </Button>
            {events.length > 0 && (
              <Button type="submit" variant="primary" loading={savingAssign}>
                Lưu phân bổ lễ
              </Button>
            )}
          </div>
        </form>
      </Dialog>

      {/* Bulk Assign Modal */}
      <Dialog
        open={bulkAssignOpen}
        onClose={() => !savingBulkAssign && setBulkAssignOpen(false)}
        title="Gán buổi lễ cho khách đã chọn"
        description={`Chọn các buổi lễ áp dụng cho ${selectedGuestIds.length} khách mời đã chọn.`}
      >
        <form onSubmit={handleSaveBulkAssign} className="space-y-4">
          {events.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E8E2D9] px-4 py-5 text-center text-xs text-[#6B655E]">
              Thiệp chưa có lễ nào. Hãy thêm lễ ở mục &ldquo;Lễ &amp; địa điểm&rdquo; trước.
            </p>
          ) : (
            <div className="space-y-2">
              {events.map((evt) => {
                const checked = bulkEventIds.includes(evt.id);
                const dateParts = formatWeddingDateParts(evt.startsAt);
                return (
                  <label
                    key={evt.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                      checked
                        ? "border-[#7A1C24] bg-[#FAF8F5]"
                        : "border-[#E8E2D9] bg-white hover:border-[#B89B72]",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBulkEventSelection(evt.id)}
                      className="mt-1 h-4 w-4 rounded border-[#E8E2D9] accent-[#7A1C24]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#1F1D1A]">{evt.title}</p>
                      <p className="mt-0.5 text-xs text-[#6B655E]">
                        {dateParts.time} · {dateParts.dotDate} · {evt.venueName}
                      </p>
                    </div>
                  </label>
                );
              })}

              {bulkEventIds.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setBulkEventIds([])}
                    className="cursor-pointer text-xs font-medium text-[#7A1C24] underline underline-offset-4 hover:text-[#5E141B]"
                  >
                    Bỏ chọn tất cả (hiển thị mọi lễ)
                  </button>
                </div>
              )}
            </div>
          )}

          {bulkAssignError && (
            <p role="alert" className="text-xs text-rose-600">
              {bulkAssignError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setBulkAssignOpen(false)}
              disabled={savingBulkAssign}
            >
              Hủy
            </Button>
            {events.length > 0 && (
              <Button type="submit" variant="primary" loading={savingBulkAssign}>
                Lưu phân bổ lễ
              </Button>
            )}
          </div>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingGuest)}
        onClose={() => !deleting && setDeletingGuest(null)}
        title="Xác nhận xóa khách mời"
        description={
          deletingGuest
            ? `Bạn có chắc muốn xóa "${deletingGuest.name}"? Link thiệp riêng đã gửi cho khách này sẽ không còn mở được nữa.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setDeletingGuest(null)}
            disabled={deleting}
          >
            Hủy
          </Button>
          <Button
            variant="danger"
            loading={deleting}
            onClick={handleConfirmDelete}
          >
            Xóa khách mời
          </Button>
        </div>
      </Dialog>

      {/* Bulk Delete Dialog */}
      <Dialog
        open={bulkDeleteOpen}
        onClose={() => !bulkDeleting && setBulkDeleteOpen(false)}
        title="Xác nhận xóa khách mời"
        description={
          selectedGuestIds.length > 0
            ? `Bạn có chắc muốn xóa ${selectedGuestIds.length} khách mời đã chọn? Link thiệp riêng của những khách này sẽ không còn mở được nữa.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setBulkDeleteOpen(false)}
            disabled={bulkDeleting}
          >
            Hủy
          </Button>
          <Button
            variant="danger"
            loading={bulkDeleting}
            onClick={handleConfirmBulkDelete}
          >
            Xóa {selectedGuestIds.length} khách mời
          </Button>
        </div>
      </Dialog>

      {vipModalOpen && (
        <VipFeatureModal
          open={vipModalOpen}
          onClose={() => setVipModalOpen(false)}
          onUpgrade={onRequestUpgrade}
        />
      )}
    </div>
  );
}
