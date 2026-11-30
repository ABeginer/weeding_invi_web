import { getGuestLimitMessage, getPlanLimits } from "@/config/plans";
import { authRoute, fail, json, readBody, text } from "@/lib/server/http";
import { chunkIds, fetchAllRows } from "@/lib/server/pagination";
import { toGuest, type GuestRow } from "@/lib/server/mappers";
import { db } from "@/lib/server/supabase";
import {
  TRIAL_GUEST_LIFETIME_MESSAGE,
  TRIAL_GUEST_LIMIT_MESSAGE,
  TRIAL_MAX_GUESTS,
} from "@/lib/server/trial";
import { getOwnedWedding } from "@/lib/server/weddings";

type Ctx = { params: Promise<{ id: string }> };

async function loadEventMap(
  client: ReturnType<typeof db>,
  rows: GuestRow[],
): Promise<Map<string, string[]>> {
  const eventMap = new Map<string, string[]>();
  if (rows.length === 0) return eventMap;

  const chunks = chunkIds(rows.map((row) => row.id), 200);
  const results = await Promise.all(
    chunks.map((chunk) =>
      client
        .from("guest_events")
        .select("guest_id, event_id")
        .in("guest_id", chunk),
    ),
  );
  for (const { data: links, error: linkError } of results) {
    if (linkError) throw linkError;
    for (const row of links ?? []) {
      const gId = String(row.guest_id);
      const eId = String(row.event_id);
      const current = eventMap.get(gId) ?? [];
      current.push(eId);
      eventMap.set(gId, current);
    }
  }

  return eventMap;
}

export const GET = authRoute<Ctx>(async (req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id, user.email);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const client = db();
  const url = new URL(req.url);
  const pageParam = url.searchParams.get("page");

  // Không có `page` => giữ hành vi cũ (trả toàn bộ), dùng cho màn hình khác.
  if (!pageParam) {
    const rows = await fetchAllRows<GuestRow>((from, to) =>
      client
        .from("guests")
        .select("*")
        .eq("wedding_id", wedding.id)
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    const eventMap = await loadEventMap(client, rows);
    return json(rows.map((row) => toGuest(row, eventMap.get(row.id) ?? [])));
  }

  const page = Math.max(1, parseInt(pageParam, 10) || 1);
  const exportAll = url.searchParams.get("export") === "1";
  const pageSize = Math.min(
    200,
    Math.max(10, parseInt(url.searchParams.get("pageSize") || "50", 10) || 50),
  );
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 100);
  const statusRaw = url.searchParams.get("status") ?? "";
  const filterRaw = url.searchParams.get("filter") ?? statusRaw;
  const eventId = (url.searchParams.get("eventId") ?? "").trim();
  const sideRaw = url.searchParams.get("side") ?? "";
  const sideFilter =
    sideRaw === "groom" || sideRaw === "bride" || sideRaw === "both"
      ? sideRaw
      : "";

  // Tải toàn bộ danh sách khách của 1 thiệp để tính bộ đếm KPI & lọc chính xác tuyệt đối khi >50 khách
  const allRows = await fetchAllRows<GuestRow>((from, to) =>
    client
      .from("guests")
      .select("*")
      .eq("wedding_id", wedding.id)
      .order("created_at", { ascending: false })
      .range(from, to),
  );
  const eventMap = await loadEventMap(client, allRows);
  const allGuests = allRows.map((row) => toGuest(row, eventMap.get(row.id) ?? []));

  const byEvent: Record<string, number> = {};
  let accepted = 0;
  let declined = 0;
  let pending = 0;
  let sent = 0;
  let unsent = 0;
  let veg = 0;
  let unassigned = 0;
  let checkedIn = 0;

  for (const g of allGuests) {
    if (g.status === "accepted") accepted += 1;
    else if (g.status === "declined") declined += 1;
    else pending += 1;

    if (g.isSent) sent += 1;
    else unsent += 1;

    if (g.diet === "veg" || g.dietaryPreference === "vegetarian") veg += 1;
    if (!g.tableNumber) unassigned += 1;
    if (g.checkedInAt) checkedIn += 1;

    const evIds = g.eventIds ?? [];
    if (evIds.length > 0) {
      for (const evId of evIds) {
        byEvent[evId] = (byEvent[evId] ?? 0) + 1;
      }
    }
  }

  const filtered = allGuests.filter((g) => {
    if (eventId && eventId !== "all") {
      const evIds = g.eventIds ?? [];
      if (evIds.length > 0 && !evIds.includes(eventId)) return false;
    }
    if (sideFilter && g.side !== sideFilter) return false;

    if (filterRaw === "accepted" && g.status !== "accepted") return false;
    if (filterRaw === "declined" && g.status !== "declined") return false;
    if (filterRaw === "pending" && g.status !== "pending") return false;
    if (filterRaw === "sent" && !g.isSent) return false;
    if (filterRaw === "unsent" && g.isSent) return false;
    if (filterRaw === "veg" && g.diet !== "veg" && g.dietaryPreference !== "vegetarian") {
      return false;
    }
    if (filterRaw === "unassigned" && Boolean(g.tableNumber)) return false;
    if (filterRaw === "checkedIn" && !g.checkedInAt) return false;

    if (q) {
      const hay = [
        g.name,
        g.phone ?? "",
        g.tableNumber ?? "",
        g.groupLabel ?? "",
        g.note ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const items = exportAll
    ? filtered.slice(0, 2000)
    : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return json({
    items,
    page: exportAll ? 1 : safePage,
    pageSize: exportAll ? items.length : pageSize,
    total,
    totalPages: exportAll ? 1 : totalPages,
    summary: {
      total: allGuests.length,
      accepted,
      declined,
      pending,
      sent,
      unsent,
      veg,
      unassigned,
      checkedIn,
      byEvent,
    },
  });
});

export const POST = authRoute<Ctx>(async (req, user, { params }) => {
  const { id } = await params;
  const wedding = await getOwnedWedding(id, user.id, user.email);
  if (!wedding) return fail("Không tìm thấy thiệp cưới.", 404);

  const body = await readBody(req);
  const name = text(body?.name, 100);
  if (!name) return fail("Vui lòng nhập tên khách mời (tối đa 100 ký tự).");

  const client = db();
  const { count, error: countError } = await client
    .from("guests")
    .select("id", { count: "exact", head: true })
    .eq("wedding_id", wedding.id);

  if (countError) throw countError;
  const currentCount = count ?? 0;

  const isTrialWedding =
    wedding.plan === "free" && wedding.trial_plan === "pro";
  const maxGuests = isTrialWedding
    ? TRIAL_MAX_GUESTS
    : getPlanLimits(wedding.plan).guests;
  if (maxGuests !== null && currentCount >= maxGuests) {
    return fail(
      isTrialWedding ? TRIAL_GUEST_LIMIT_MESSAGE : getGuestLimitMessage(wedding.plan),
      403,
    );
  }

  const insertData: Record<string, unknown> = {
    wedding_id: wedding.id,
    name,
  };

  if (body?.relationshipGroup !== undefined) {
    const value = body.relationshipGroup;
    if (
      value !== null &&
      value !== "elder" &&
      value !== "peer_formal" &&
      value !== "close_friend" &&
      value !== "family"
    ) {
      return fail("Nhóm vai vế không hợp lệ.");
    }
    insertData.relationship_group = value;
  }

  if (body?.customPronounHost !== undefined) {
    insertData.custom_pronoun_host = text(body.customPronounHost, 60);
  }
  if (body?.customPronounGuest !== undefined) {
    insertData.custom_pronoun_guest = text(body.customPronounGuest, 60);
  }
  if (body?.tableNumber !== undefined) {
    const rawTable = text(body.tableNumber, 40);
    if (rawTable !== null && wedding.plan !== "vip") {
      return fail("Tính năng xếp bàn và thẻ check-in chỉ khả dụng trên gói Pro.", 403);
    }
    insertData.table_number = rawTable;
  }
  if (body?.dietaryPreference !== undefined) {
    const value = body.dietaryPreference;
    if (value !== null && value !== "standard" && value !== "vegetarian") {
      return fail("Chế độ ăn không hợp lệ.");
    }
    insertData.dietary_preference = value;
    insertData.diet = value === "vegetarian" ? "veg" : value === "standard" ? "meat" : null;
  }
  if (body?.side !== undefined) {
    const value = body.side;
    if (value !== null && value !== "groom" && value !== "bride" && value !== "both") {
      return fail("Bên mời không hợp lệ.");
    }
    insertData.side = value;
  }
  if (body?.groupLabel !== undefined) {
    insertData.group_label = text(body.groupLabel, 60);
  }
  if (body?.phone !== undefined) {
    insertData.phone = text(body.phone, 30);
  }
  if (body?.note !== undefined) {
    insertData.note = text(body.note, 300);
  }
  if (typeof body?.isSent === "boolean") {
    insertData.is_sent = body.isSent;
    insertData.sent_at = body.isSent ? new Date().toISOString() : null;
  }

  const { data, error } = await client
    .from("guests")
    .insert(insertData)
    .select("*")
    .single();

  if (error) {
    const code = (error as { code?: string }).code ?? "";
    const msg = (error as { message?: string }).message ?? "";
    if (
      code === "P0001" &&
      (msg.includes("TRIAL_GUEST_LIMIT_REACHED") ||
        msg.includes("TRIAL_GUEST_LIFETIME_LIMIT_REACHED") ||
        msg.includes("FREE_GUEST_LIMIT_REACHED") ||
        msg.includes("FREE_GUEST_LIFETIME_LIMIT_REACHED"))
    ) {
      if (msg.includes("TRIAL_GUEST_LIFETIME_LIMIT_REACHED")) {
        return fail(TRIAL_GUEST_LIFETIME_MESSAGE, 403);
      }
      if (msg.includes("TRIAL_GUEST_LIMIT_REACHED")) {
        return fail(TRIAL_GUEST_LIMIT_MESSAGE, 403);
      }
      return fail(
        msg.includes("FREE_GUEST_LIFETIME_LIMIT_REACHED")
          ? "Tiệc Miễn phí đã dùng hết lượt tạo/thay thế khách (tối đa 25 lượt cho 20 khách). Nâng cấp gói Standard để không giới hạn khách mời."
          : getGuestLimitMessage(wedding.plan),
        403,
      );
    }
    if (code === "42703" || code === "PGRST204") {
      const fallbackInsert: Record<string, unknown> = {
        wedding_id: wedding.id,
        name,
      };
      if (insertData.diet !== undefined) fallbackInsert.diet = insertData.diet;
      const { data: fallbackData, error: fallbackError } = await client
        .from("guests")
        .insert(fallbackInsert)
        .select("*")
        .single();
      if (fallbackError) throw fallbackError;
      return json(toGuest(fallbackData as GuestRow, []), 201);
    }
    throw error;
  }
  return json(toGuest(data as GuestRow, []), 201);
});
