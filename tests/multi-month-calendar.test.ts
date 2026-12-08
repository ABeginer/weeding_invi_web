import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMonthCalendar,
  computeEventMonths,
} from "../lib/calendar-months.ts";
import type { WeddingEvent } from "../lib/wedding-types.ts";

function makeEvent(id: string, startsAt: string, title: string): WeddingEvent {
  return {
    id,
    title,
    startsAt,
    lunarDate: "",
    venueName: "Nhà hàng Demo",
    venueAddress: "TP.HCM",
    mapEmbedUrl: "",
    mapDirectionsUrl: "",
    position: 0,
  };
}

test("computeEventMonths & buildMonthCalendar — cùng tháng vs khác tháng vs khác năm", async (t) => {
  await t.test("2 ngày cùng tháng chỉ trả về 1 tháng (không hiện tab thừa)", () => {
    const events = [
      makeEvent("e1", "2027-06-12T10:30:00+07:00", "Lễ Vu Quy"),
      makeEvent("e2", "2027-06-19T18:00:00+07:00", "Tiệc Báo Hỷ"),
    ];
    const months = computeEventMonths(events, { year: 2027, month: 5 });
    assert.equal(months.length, 1);
    assert.equal(months[0].shortLabel, "Tháng 06");
  });

  await t.test("2 ngày khác tháng trả về 2 tháng và đánh dấu đúng ngày ở từng tháng", () => {
    const primaryStr = "2027-06-28T10:00:00+07:00";
    const events = [
      makeEvent("e1", primaryStr, "Lễ Vu Quy"),
      makeEvent("e2", "2027-07-05T17:30:00+07:00", "Lễ Thành Hôn"),
    ];
    const months = computeEventMonths(events, { year: 2027, month: 5 });
    assert.equal(months.length, 2);
    assert.deepEqual(
      months.map((m) => m.shortLabel),
      ["Tháng 06", "Tháng 07"],
    );

    const juneGrid = buildMonthCalendar(2027, 5, events, primaryStr);
    const julyGrid = buildMonthCalendar(2027, 6, events, primaryStr);
    assert.deepEqual(
      juneGrid.cells.filter((c) => c.events.length > 0 || c.isPrimary).map((c) => c.day),
      [28],
    );
    assert.deepEqual(
      julyGrid.cells.filter((c) => c.events.length > 0 || c.isPrimary).map((c) => c.day),
      [5],
    );
  });

  await t.test("2 ngày khác năm kèm hậu tố năm để không nhầm tháng", () => {
    const events = [
      makeEvent("e1", "2026-12-28T10:00:00+07:00", "Lễ Vu Quy"),
      makeEvent("e2", "2027-01-04T17:30:00+07:00", "Lễ Thành Hôn"),
    ];
    const months = computeEventMonths(events, { year: 2026, month: 11 });
    assert.equal(months.length, 2);
    assert.deepEqual(
      months.map((m) => m.shortLabel),
      ["T12/26", "T01/27"],
    );
  });
});
