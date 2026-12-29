"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CalendarHeart,
  ExternalLink,
  GripVertical,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  getEventLimitMessage,
  getPlanLabel,
  getPlanLimits,
} from "@/config/plans";
import {
  ApiError,
  createEvent,
  deleteEvent,
  reorderEvents,
  updateEvent,
} from "@/lib/api";
import {
  EVENT_ADDRESS_MAX_LENGTH,
  EVENT_LUNAR_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
  EVENT_URL_MAX_LENGTH,
  EVENT_VENUE_MAX_LENGTH,
  toIsoPlus07,
  weddingEventInputSchema,
  type WeddingEvent,
  type WeddingPlan,
} from "@/lib/types";
import { cn, formatWeddingDateParts } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { toDatetimeLocalVn } from "@/lib/date-input";
import { convertSolarToLunar, isValidSolarDate } from "@/lib/lunar";

export function formatDefaultLunarDateFromSolar(dateStr: string): string {
  if (!dateStr) return "";
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (!isValidSolarDate(day, month, year)) return "";
  const res = convertSolarToLunar(day, month, year);
  return `${res.lunarDay} tháng ${res.lunarMonth}${res.isLeapMonth ? " (nhuận)" : ""} năm ${res.yearCanChi}`;
}

interface EventsManagerProps {
  weddingId: string;
  plan: WeddingPlan;
  events: WeddingEvent[];
  defaultDateIso: string;
  onEventsChange: (events: WeddingEvent[]) => void;
}

interface EventFormState {
  title: string;
  startsAtLocal: string;
  lunarDate: string;
  venueName: string;
  venueAddress: string;
  mapEmbedUrl: string;
  mapDirectionsUrl: string;
}

function createEmptyEventForm(defaultDateIso: string): EventFormState {
  const startsAtLocal = toDatetimeLocalVn(defaultDateIso) || "2027-01-01T10:00";
  return {
    title: "",
    startsAtLocal,
    lunarDate: formatDefaultLunarDateFromSolar(startsAtLocal),
    venueName: "",
    venueAddress: "",
    mapEmbedUrl: "",
    mapDirectionsUrl: "",
  };
}

function toEventFormState(event: WeddingEvent): EventFormState {
  return {
    title: event.title,
    startsAtLocal: toDatetimeLocalVn(event.startsAt),
    lunarDate: event.lunarDate,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    mapEmbedUrl: event.mapEmbedUrl ?? "",
    mapDirectionsUrl: event.mapDirectionsUrl ?? "",
  };
}

export function EventsManager({
  weddingId,
  plan,
  events,
  defaultDateIso,
  onEventsChange,
}: EventsManagerProps) {
  const { showToast } = useToast();
  const limits = getPlanLimits(plan);
  const reachedLimit = events.length >= limits.events;

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingEvent, setEditingEvent] = React.useState<WeddingEvent | null>(null);
  const [form, setForm] = React.useState<EventFormState>(() =>
    createEmptyEventForm(defaultDateIso),
  );
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [deletingEvent, setDeletingEvent] = React.useState<WeddingEvent | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const [reordering, setReordering] = React.useState(false);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);

  const handleCloseForm = React.useCallback(() => {
    if (!submitting) {
      setFormOpen(false);
    }
  }, [submitting]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(createEmptyEventForm(defaultDateIso));
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (evt: WeddingEvent) => {
    setEditingEvent(evt);
    setForm(toEventFormState(evt));
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payloadCandidate = {
      title: form.title,
      startsAt: toIsoPlus07(form.startsAtLocal),
      lunarDate: form.lunarDate,
      venueName: form.venueName,
      venueAddress: form.venueAddress,
      mapEmbedUrl: form.mapEmbedUrl.trim() || null,
      mapDirectionsUrl: form.mapDirectionsUrl.trim() || null,
    };

    const parsed = weddingEventInputSchema.safeParse(payloadCandidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : "_form";
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError(parsed.error.issues[0]?.message ?? "Vui lòng kiểm tra lại thông tin lễ.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingEvent) {
        const updated = await updateEvent(weddingId, editingEvent.id, parsed.data);
        onEventsChange(
          events.map((item) => (item.id === updated.id ? updated : item)),
        );
        showToast(`Đã cập nhật "${updated.title}"`, "success");
      } else {
        const created = await createEvent(weddingId, parsed.data);
        onEventsChange([...events, created]);
        showToast(`Đã thêm "${created.title}"`, "success");
      }
      setFormOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setFormOpen(false);
        window.location.assign("/auth/login");
        return;
      }
      if (err instanceof ApiError && err.code === "PLAN_LIMIT") {
        setFormError(
          "Bạn đã đạt giới hạn buổi lễ của gói hiện tại. Vui lòng nâng cấp gói Standard để tạo không giới hạn buổi lễ.",
        );
        return;
      }
      if (err instanceof ApiError && err.field) {
        setFieldErrors({ [err.field]: err.message });
      }
      setFormError(
        err instanceof Error ? err.message : "Không thể lưu thông tin lễ.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    try {
      await deleteEvent(weddingId, deletingEvent.id);
      onEventsChange(events.filter((item) => item.id !== deletingEvent.id));
      showToast(`Đã xóa lễ "${deletingEvent.title}"`, "success");
      setDeletingEvent(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setDeletingEvent(null);
        window.location.assign("/auth/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "Không thể xóa lễ.",
        "error",
      );
    } finally {
      setDeleting(false);
    }
  };

  const applyReorder = async (nextList: WeddingEvent[]) => {
    const previous = events;
    const normalized = nextList.map((evt, index) => ({
      ...evt,
      position: index,
    }));
    onEventsChange(normalized);
    setReordering(true);
    try {
      const saved = await reorderEvents(
        weddingId,
        normalized.map((evt, index) => ({ id: evt.id, position: index })),
      );
      onEventsChange(saved);
    } catch (err) {
      onEventsChange(previous);
      if (err instanceof ApiError && err.status === 401) {
        window.location.assign("/auth/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "Không thể sắp xếp lại thứ tự lễ.",
        "error",
      );
    } finally {
      setReordering(false);
    }
  };

  const moveByOffset = (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= events.length || reordering) return;
    const copy = [...events];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    applyReorder(copy);
  };

  const handleDropOnEvent = (targetId: string) => {
    if (!draggingId || draggingId === targetId || reordering) {
      setDraggingId(null);
      return;
    }
    const fromIndex = events.findIndex((e) => e.id === draggingId);
    const toIndex = events.findIndex((e) => e.id === targetId);
    setDraggingId(null);
    if (fromIndex < 0 || toIndex < 0) return;
    const copy = [...events];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    applyReorder(copy);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2 sm:items-center">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold text-fg sm:text-2xl">
            Lễ &amp; địa điểm tổ chức
          </h2>
          <p className="text-xs text-fg-muted sm:text-sm">
            Đang có {events.length}/{limits.events} lễ (gói {getPlanLabel(plan)}).
            <span className="hidden sm:inline"> Lễ đầu tiên được dùng cho đồng hồ đếm ngược.</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            disabled={reachedLimit}
            title={reachedLimit ? getEventLimitMessage(plan) : undefined}
            className="min-h-[40px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Thêm buổi lễ</span>
            {reachedLimit && plan === "free" && (
              <span className="ml-1 rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-fg">
                Standard
              </span>
            )}
          </Button>
          {reachedLimit && plan === "free" && (
            <Link
              href="/#bang-gia"
              className="hidden text-xs font-semibold text-accent-text underline underline-offset-2 hover:text-accent-hover sm:inline"
            >
              Nâng cấp Standard
            </Link>
          )}
        </div>
      </div>

      {reachedLimit && (
        <div className="rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-xs text-text sm:text-sm">
          {getEventLimitMessage(plan)}{" "}
          <Link href="/#bang-gia" className="font-semibold text-text underline">
            Xem bảng giá
          </Link>
        </div>
      )}

      {events.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/35 bg-accent-soft text-accent-text">
            <CalendarHeart className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-xl font-semibold text-fg">
            Chưa có lễ hoặc tiệc cưới nào
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-fg-muted">
            Thêm Lễ Gia Tiên, Lễ Thành Hôn hoặc Tiệc Mừng để hiển thị lịch trình, bản đồ và chỉ đường trên thiệp.
          </p>
          <Button variant="primary" className="mt-5" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Thêm lễ đầu tiên</span>
          </Button>
        </Card>
      ) : (
        <div className="space-y-3 lg:space-y-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-[#E8E2D7] lg:bg-white lg:divide-y lg:divide-[#EFECE6]">
          {events.map((evt, index) => {
            const dateParts = formatWeddingDateParts(evt.startsAt);
            const isDragging = draggingId === evt.id;

            return (
              <Card
                key={evt.id}
                draggable={!reordering && events.length > 1}
                onDragStart={() => setDraggingId(evt.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnEvent(evt.id)}
                onDragEnd={() => setDraggingId(null)}
                className={cn(
                  "p-4 transition-all sm:p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-6 lg:shadow-none",
                  isDragging && "border-accent opacity-60",
                )}
              >
                <div className="flex items-start gap-3">
                  {events.length > 1 && (
                    <div
                      className="hidden shrink-0 cursor-grab pt-1 text-fg-muted active:cursor-grabbing sm:block"
                      title="Kéo thả để đổi thứ tự hiển thị"
                    >
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="shrink-0 rounded-full border border-accent/40 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-text">
                            #{index + 1}
                          </span>
                          <h3 className="truncate font-display text-lg font-semibold text-fg sm:text-xl">
                            {evt.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs font-medium text-accent-text">
                          {dateParts.day}/{dateParts.month}/{dateParts.year} {dateParts.time}
                          {evt.lunarDate ? ` (Âm lịch: ${evt.lunarDate})` : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        {events.length > 1 && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={index === 0 || reordering}
                              onClick={() => moveByOffset(index, -1)}
                              aria-label={`Di chuyển "${evt.title}" lên`}
                            >
                              <ArrowUp className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={index === events.length - 1 || reordering}
                              onClick={() => moveByOffset(index, 1)}
                              aria-label={`Di chuyển "${evt.title}" xuống`}
                            >
                              <ArrowDown className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(evt)}
                          aria-label={`Sửa "${evt.title}"`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingEvent(evt)}
                          aria-label={`Xóa "${evt.title}"`}
                          className="text-danger-fg hover:bg-danger-bg"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-bg p-3 text-xs lg:rounded-r-xl lg:rounded-l-none lg:border-0 lg:border-l-2 lg:border-l-[#B6965E]/55 lg:bg-[#FAF8F5]/75">
                      <p className="font-semibold text-fg">{evt.venueName}</p>
                      {evt.venueAddress && (
                        <p className="mt-0.5 text-fg-muted">{evt.venueAddress}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[11px]",
                            evt.mapDirectionsUrl ? "text-success-fg" : "text-fg-muted",
                          )}
                        >
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {evt.mapDirectionsUrl
                              ? "Đã gắn link chỉ đường Google Maps"
                              : "Chưa gắn link chỉ đường Google Maps"}
                          </span>
                        </span>
                        {evt.mapDirectionsUrl && (
                          <a
                            href={evt.mapDirectionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-text underline underline-offset-4 hover:text-accent-hover"
                          >
                            <span>Mở Google Maps</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal tạo / sửa lễ */}
      <Dialog
        open={formOpen}
        onClose={handleCloseForm}
        title={editingEvent ? `Chỉnh sửa "${editingEvent.title}"` : "Thêm lễ cưới mới"}
        description="Thông tin ngày giờ, địa điểm và Google Maps sẽ hiển thị ngay trên thiệp cưới."
        className="max-w-lg"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4" noValidate>
          <Input
            label="Tên lễ *"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            maxLength={EVENT_TITLE_MAX_LENGTH}
            placeholder="Ví dụ: Lễ Thành Hôn / Tiệc Mừng Nhà Gái"
            error={fieldErrors.title}
            autoFocus
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="datetime-local"
              label="Ngày giờ bắt đầu *"
              value={form.startsAtLocal}
              onChange={(e) => {
                const nextStartsAt = e.target.value;
                const autoLunar = formatDefaultLunarDateFromSolar(nextStartsAt);
                setForm((p) => ({
                  ...p,
                  startsAtLocal: nextStartsAt,
                  lunarDate: autoLunar || p.lunarDate,
                }));
              }}
              error={fieldErrors.startsAt}
            />
            <div>
              <Input
                label="Ngày âm lịch"
                value={form.lunarDate}
                onChange={(e) => setForm((p) => ({ ...p, lunarDate: e.target.value }))}
                maxLength={EVENT_LUNAR_MAX_LENGTH}
                placeholder="Ngày 24 tháng 11 năm Bính Ngọ"
                error={fieldErrors.lunarDate}
              />
              <div className="mt-1 flex items-center justify-between text-[11px]">
                <span className="text-fg-muted">Tự động tính từ ngày dương</span>
                <button
                  type="button"
                  onClick={() => {
                    const autoLunar = formatDefaultLunarDateFromSolar(form.startsAtLocal);
                    if (autoLunar) {
                      setForm((p) => ({ ...p, lunarDate: autoLunar }));
                    }
                  }}
                  className="cursor-pointer text-accent-text hover:underline"
                >
                  Tính lại
                </button>
              </div>
            </div>
          </div>

          <Input
            label="Tên địa điểm / sảnh tiệc *"
            value={form.venueName}
            onChange={(e) => setForm((p) => ({ ...p, venueName: e.target.value }))}
            maxLength={EVENT_VENUE_MAX_LENGTH}
            placeholder="Ví dụ: Trung tâm Tiệc cưới White Palace"
            error={fieldErrors.venueName}
          />

          <Input
            label="Địa chỉ chi tiết"
            value={form.venueAddress}
            onChange={(e) => setForm((p) => ({ ...p, venueAddress: e.target.value }))}
            maxLength={EVENT_ADDRESS_MAX_LENGTH}
            placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
            error={fieldErrors.venueAddress}
          />

          <Input
            label="Link chỉ đường Google Maps (tùy chọn)"
            value={form.mapDirectionsUrl}
            onChange={(e) =>
              setForm((p) => ({ ...p, mapDirectionsUrl: e.target.value }))
            }
            maxLength={EVENT_URL_MAX_LENGTH}
            placeholder="Dán link chia sẻ địa điểm từ Google Maps"
            hint="Mở Google Maps → chọn địa điểm → bấm Chia sẻ → Sao chép liên kết."
            error={fieldErrors.mapDirectionsUrl}
          />

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger-fg"
            >
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={submitting}
            >
              Hủy
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {editingEvent ? "Lưu thay đổi" : "Thêm lễ"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal xác nhận xóa lễ */}
      <Dialog
        open={Boolean(deletingEvent)}
        onClose={() => !deleting && setDeletingEvent(null)}
        title="Xác nhận xóa lễ cưới"
        description={
          deletingEvent
            ? `Bạn có chắc muốn xóa "${deletingEvent.title}"? Khách mời đang được gán riêng vào lễ này cũng sẽ được gỡ khỏi lễ.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setDeletingEvent(null)}
            disabled={deleting}
          >
            Hủy
          </Button>
          <Button
            variant="danger"
            loading={deleting}
            onClick={handleConfirmDelete}
          >
            Xóa lễ
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

