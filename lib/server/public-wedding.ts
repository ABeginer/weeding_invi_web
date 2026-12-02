import { SLUG_RE } from "./http";
import { toEvent, toPhoto, type EventRow, type PhotoRow } from "./mappers";
import { db } from "./supabase";
import { normalizeWeddingContent } from "../wedding-data";
import { validateWeddingSlug } from "../wedding-slug";
import { emptyGiftInfo } from "../wedding-types";
import type {
  GuestDiet,
  GuestStatus,
  WeddingContent,
  WeddingEvent,
  WeddingPhoto,
  WeddingPlan,
} from "../types";
import { getGuestVisibleEvents, isWeddingSuspendedRow, listWeddingEvents, listWeddingPhotos } from "./weddings";

interface PublicWeddingRow {
  id: string;
  slug: string;
  template_id: string;
  plan: string | null;
  content: unknown;
  suspended?: boolean | null;
  trial_plan?: string | null;
  trial_expires_at?: string | null;
  public_view_count?: number | null;
  parent_wedding_id?: string | null;
}

const PUBLIC_WEDDING_SELECTS = [
  "id, slug, template_id, plan, content, suspended, trial_plan, trial_expires_at, public_view_count, parent_wedding_id",
  "id, slug, template_id, plan, content, suspended, trial_plan, trial_expires_at, public_view_count",
  "id, slug, template_id, plan, content, suspended",
  "id, slug, template_id, plan, content",
] as const;

interface MaybeSingleResult {
  data: unknown;
  error: unknown;
}

/**
 * Đọc thiệp theo thứ tự cột giàu → nghèo để vẫn chạy trên DB chưa có
 * `suspended` (v10) hoặc cột designer (v15).
 */
async function loadWeddingRow(
  query: (columns: string) => PromiseLike<MaybeSingleResult>,
): Promise<PublicWeddingRow | null> {
  let lastError: unknown = null;
  for (const columns of PUBLIC_WEDDING_SELECTS) {
    const { data, error } = await query(columns);
    if (!error) return (data as PublicWeddingRow | null) ?? null;
    lastError = error;
    if (!isMissingOptionalColumn(error)) throw error;
  }
  throw lastError;
}

function isMissingOptionalColumn(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; message?: unknown };
  const code = typeof err.code === "string" ? err.code : "";
  const message = typeof err.message === "string" ? err.message : "";
  return (
    code === "42703" ||
    code === "PGRST204" ||
    /column .* does not exist|schema cache/i.test(message)
  );
}

const GUEST_BASE_COLUMNS = "id, wedding_id, name";
const GUEST_SALUTATION_COLUMNS =
  `${GUEST_BASE_COLUMNS}, relationship_group, custom_pronoun_host, custom_pronoun_guest`;
const GUEST_FULL_COLUMNS =
  `${GUEST_SALUTATION_COLUMNS}, status, plus_ones, diet, song_request, ride_needed, view_count, table_number, dietary_preference`;

interface GuestLookupRow {
  id: string;
  wedding_id: string;
  name: string;
  relationship_group?: string | null;
  custom_pronoun_host?: string | null;
  custom_pronoun_guest?: string | null;
  status?: GuestStatus | null;
  plus_ones?: number | null;
  diet?: GuestDiet | null;
  song_request?: string | null;
  ride_needed?: boolean | null;
  view_count?: number | null;
  table_number?: string | null;
  dietary_preference?: string | null;
}

const RELATIONSHIP_GROUPS = [
  "elder",
  "peer_formal",
  "close_friend",
  "family",
] as const;

type RelationshipGroup = (typeof RELATIONSHIP_GROUPS)[number];

function toRelationshipGroup(value: unknown): RelationshipGroup | null {
  return RELATIONSHIP_GROUPS.find((group) => group === value) ?? null;
}

async function loadGuestRow(
  query: (columns: string) => PromiseLike<MaybeSingleResult>,
): Promise<GuestLookupRow | null> {
  for (const columns of [
    GUEST_FULL_COLUMNS,
    GUEST_SALUTATION_COLUMNS,
    GUEST_BASE_COLUMNS,
  ]) {
    const { data, error } = await query(columns);
    if (!error) return (data as GuestLookupRow | null) ?? null;
    if (columns === GUEST_BASE_COLUMNS || !isMissingOptionalColumn(error)) {
      throw error;
    }
  }
  return null;
}

export interface PublicWeddingData {
  id: string;
  slug: string;
  templateId: string;
  plan: WeddingPlan;
  trialPlan: "pro" | null;
  trialExpiresAt: string | null;
  publicViewCount: number;
  parentWeddingId?: string | null;
  content: WeddingContent;
  events: WeddingEvent[];
  photos: WeddingPhoto[];
}

export interface PublicGuestSalutationData {
  relationshipGroup: RelationshipGroup | null;
  customPronounHost: string | null;
  customPronounGuest: string | null;
}

export interface PublicGuestWeddingData extends PublicWeddingData {
  guestId: string;
  guestName: string;
  guestSalutation: PublicGuestSalutationData;
  rsvpStatus: GuestStatus;
  plusOnes: number;
  diet: GuestDiet | null;
  songRequest: string | null;
  rideNeeded: boolean;
  viewCount: number;
  tableNumber: string | null;
  dietaryPreference: "standard" | "vegetarian" | null;
}

function filterPublicPhotos(
  allPhotos: WeddingPhoto[],
  normalized: WeddingContent,
  plan: WeddingPlan,
): WeddingPhoto[] {
  const isGiftHidden =
    Array.isArray(normalized.hiddenSections) &&
    normalized.hiddenSections.includes("gift");
  const moderation = normalized.photoModeration ?? {};
  const isAutoApprove = normalized.photoApprovalMode === "auto";

  return allPhotos.filter((photo) => {
    if (isGiftHidden && photo.kind === "gift") return false;
    if (photo.kind !== "album") return true;

    // Gói Standard (pro): ảnh album do cô dâu chú rể tự tải lên cho khách xem (chỉ ẩn nếu đánh dấu hidden)
    if (plan === "pro") {
      return moderation[photo.id] !== "hidden";
    }
    // Gói Pro 399k (vip): tôn trọng nghiêm ngặt chế độ duyệt ảnh (manual/auto)
    if (plan === "vip") {
      const status = moderation[photo.id];
      return isAutoApprove ? status !== "hidden" : status === "approved";
    }
    return false;
  });
}

function sanitizePublicContent(normalized: WeddingContent): WeddingContent {
  const content: WeddingContent = { ...normalized };
  const isGiftHidden =
    Array.isArray(content.hiddenSections) &&
    content.hiddenSections.includes("gift");
  if (isGiftHidden) {
    content.gift = emptyGiftInfo();
  }
  const rec = content as Record<string, unknown>;
  delete rec.sharePin;
  delete rec.sharePinEnabled;
  delete rec.sharePinFailCount;
  delete rec.sharePinLockedUntil;
  delete rec.photoModeration;
  delete rec.suspended;
  return content;
}

function mapSortedEvents(raw: unknown): WeddingEvent[] {
  if (!Array.isArray(raw)) return [];
  return [...(raw as EventRow[])]
    .sort(
      (a, b) =>
        (a.position ?? 0) - (b.position ?? 0) ||
        String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
    )
    .map(toEvent);
}

function mapSortedPhotos(raw: unknown): WeddingPhoto[] {
  if (!Array.isArray(raw)) return [];
  return [...(raw as PhotoRow[])]
    .sort(
      (a, b) =>
        (a.position ?? 0) - (b.position ?? 0) ||
        String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
    )
    .map(toPhoto);
}

export async function getPublicWeddingBySlug(
  slug: string,
): Promise<PublicWeddingData | null> {
  const slugCheck = validateWeddingSlug(slug);
  if (!slugCheck.valid) return null;

  const client = db();

  // Fast path 1 RTT: gộp weddings + events + photos qua PostgREST embedded join
  const embeddedRes = await client
    .from("weddings")
    .select(`${PUBLIC_WEDDING_SELECTS[0]}, events(*), photos(*)`)
    .eq("slug", slugCheck.slug)
    .maybeSingle();

  let row: PublicWeddingRow | null = null;
  let events: WeddingEvent[];
  let photos: WeddingPhoto[];

  if (!embeddedRes.error) {
    if (!embeddedRes.data) return null;
    const raw = embeddedRes.data as PublicWeddingRow & {
      events?: unknown;
      photos?: unknown;
    };
    if (isWeddingSuspendedRow(raw)) return null;
    row = raw;
    events = mapSortedEvents(raw.events);
    photos = mapSortedPhotos(raw.photos);
  } else {
    // Fallback an toàn cho DB chưa đủ cột mới hoặc thiếu FK relationship
    row = await loadWeddingRow((columns) =>
      client
        .from("weddings")
        .select(columns)
        .eq("slug", slugCheck.slug)
        .maybeSingle(),
    );
    if (!row || isWeddingSuspendedRow(row)) return null;
    [events, photos] = await Promise.all([
      listWeddingEvents(row.id),
      listWeddingPhotos(row.id),
    ]);
  }

  const plan = (row.plan as WeddingPlan) ?? "free";
  const normalizedContent = normalizeWeddingContent(row.content);
  return {
    id: row.id,
    slug: row.slug,
    templateId: row.template_id,
    plan,
    trialPlan: row.trial_plan === "pro" ? "pro" : null,
    trialExpiresAt: row.trial_expires_at ?? null,
    publicViewCount:
      typeof row.public_view_count === "number" ? row.public_view_count : 0,
    parentWeddingId: row.parent_wedding_id ?? null,
    content: sanitizePublicContent(normalizedContent),
    events,
    photos: filterPublicPhotos(photos, normalizedContent, plan),
  };
}

export async function getPublicWeddingByGuestSlug(
  guestSlug: string,
): Promise<PublicGuestWeddingData | null> {
  if (!SLUG_RE.test(guestSlug)) return null;

  const client = db();

  // Fast path 1 RTT: gộp guests + guest_events + weddings + events + photos trong 1 truy vấn duy nhất
  const embeddedGuestRes = await client
    .from("guests")
    .select(
      `${GUEST_FULL_COLUMNS}, guest_events(event_id), wedding:weddings!inner(${PUBLIC_WEDDING_SELECTS[0]}, events(*), photos(*))`,
    )
    .eq("slug", guestSlug)
    .maybeSingle();

  let guest: GuestLookupRow | null = null;
  let wedding: PublicWeddingRow | null = null;
  let events: WeddingEvent[];
  let photos: WeddingPhoto[];

  if (!embeddedGuestRes.error) {
    if (!embeddedGuestRes.data) return null;
    const rawGuest = embeddedGuestRes.data as unknown as GuestLookupRow & {
      guest_events?: Array<{ event_id?: string }>;
      wedding?:
        | (PublicWeddingRow & { events?: unknown; photos?: unknown })
        | Array<PublicWeddingRow & { events?: unknown; photos?: unknown }>;
    };
    const rawWedding = Array.isArray(rawGuest.wedding)
      ? rawGuest.wedding[0]
      : rawGuest.wedding;
    if (!rawWedding || isWeddingSuspendedRow(rawWedding)) return null;

    guest = rawGuest;
    wedding = rawWedding;
    const allEvents = mapSortedEvents(rawWedding.events);
    const assignedEventIds = new Set(
      (rawGuest.guest_events ?? [])
        .map((ge) => ge.event_id)
        .filter((id): id is string => typeof id === "string"),
    );
    events =
      assignedEventIds.size > 0
        ? allEvents.filter((ev) => assignedEventIds.has(ev.id))
        : allEvents;
    photos = mapSortedPhotos(rawWedding.photos);
  } else {
    // Fallback an toàn cho DB cũ
    guest = await loadGuestRow((columns) =>
      client
        .from("guests")
        .select(columns)
        .eq("slug", guestSlug)
        .maybeSingle(),
    );

    if (!guest?.wedding_id) return null;

    [wedding, events, photos] = await Promise.all([
      loadWeddingRow((columns) =>
        client
          .from("weddings")
          .select(columns)
          .eq("id", guest!.wedding_id)
          .maybeSingle(),
      ),
      getGuestVisibleEvents(guest.wedding_id, guest.id),
      listWeddingPhotos(guest.wedding_id),
    ]);

    if (!wedding || isWeddingSuspendedRow(wedding)) return null;
  }

  const plan = (wedding.plan as WeddingPlan) ?? "free";
  const normalizedContent = normalizeWeddingContent(wedding.content);
  return {
    id: wedding.id,
    slug: wedding.slug,
    templateId: wedding.template_id,
    plan,
    trialPlan: wedding.trial_plan === "pro" ? "pro" : null,
    trialExpiresAt: wedding.trial_expires_at ?? null,
    publicViewCount:
      typeof wedding.public_view_count === "number" ? wedding.public_view_count : 0,
    parentWeddingId: wedding.parent_wedding_id ?? null,
    content: sanitizePublicContent(normalizedContent),
    events,
    photos: filterPublicPhotos(photos, normalizedContent, plan),
    guestId: guest.id,
    guestName: guest.name,
    guestSalutation: {
      relationshipGroup: toRelationshipGroup(guest.relationship_group),
      customPronounHost: guest.custom_pronoun_host ?? null,
      customPronounGuest: guest.custom_pronoun_guest ?? null,
    },
    rsvpStatus: (guest.status as GuestStatus) ?? "pending",
    plusOnes: typeof guest.plus_ones === "number" ? Math.max(0, guest.plus_ones) : 0,
    diet: (guest.diet as GuestDiet) ?? null,
    songRequest: guest.song_request ?? null,
    rideNeeded: Boolean(guest.ride_needed),
    viewCount: typeof guest.view_count === "number" ? guest.view_count : 0,
    tableNumber: guest.table_number ?? null,
    dietaryPreference:
      guest.dietary_preference === "vegetarian" ||
        guest.dietary_preference === "standard"
        ? guest.dietary_preference
        : null,
  };
}
