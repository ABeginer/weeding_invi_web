import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGoogleCalendarLink,
  buildMonthCalendarCells,
  cleanParentLine,
  createSectionOrderLookup,
  resolveDressColors,
  resolveTimeline,
  splitParentNames,
} from "../templates/shared/template-utils.ts";
import type { TemplateData } from "../lib/wedding-types.ts";

const MINIMAL_DATA = {
  dressCode: ["#11382A", "not-a-hex", "#C69D4B", "#FFFFFF", "#000000"],
  timeline: [
    { time: "17:30", label: "Đón khách" },
    { time: " ", label: "" },
  ],
} as unknown as TemplateData;

test("resolveDressColors lọc mã hex hợp lệ và giới hạn số lượng", () => {
  assert.deepEqual(resolveDressColors(MINIMAL_DATA, ["#111"], 3), [
    "#11382A",
    "#C69D4B",
    "#FFFFFF",
  ]);
  assert.deepEqual(resolveDressColors({} as TemplateData, ["#111", "#222"], 3), [
    "#111",
    "#222",
  ]);
});

test("resolveTimeline lọc mục rỗng và fallback đúng khi trống", () => {
  assert.deepEqual(resolveTimeline(MINIMAL_DATA, [{ time: "18:00", label: "Khai tiệc" }]), [
    { time: "17:30", label: "Đón khách" },
  ]);
  assert.deepEqual(resolveTimeline({} as TemplateData, [{ time: "18:00", label: "Khai tiệc" }]), [
    { time: "18:00", label: "Khai tiệc" },
  ]);
});

test("splitParentNames & cleanParentLine chuẩn hóa tên phụ huynh", () => {
  assert.equal(cleanParentLine("Thân sinh: Ông Nguyễn Văn A"), "Ông Nguyễn Văn A");
  assert.deepEqual(
    splitParentNames("Cha mẹ: Ông A & Bà B\nÔng C"),
    ["Ông A", "Bà B", "Ông C"],
  );
  assert.deepEqual(splitParentNames(undefined), []);
});

test("buildMonthCalendarCells dựng đúng lưới lịch tháng", () => {
  // Tháng 3/2027 bắt đầu từ Thứ 2 (mondayFirst=true => 0 ô trống, 31 ngày)
  const cells = buildMonthCalendarCells(2027, 2, true);
  assert.equal(cells.length, 31);
  assert.equal(cells[0], 1);
  assert.equal(cells[30], 31);
});

test("buildGoogleCalendarLink tạo URL Google Calendar hợp lệ", () => {
  const url = buildGoogleCalendarLink({
    title: "Lễ cưới A & B",
    startIso: "2026-10-10T10:00:00+07:00",
    location: "GEM Center",
  });
  assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render\?/);
  assert.match(url, /dates=20261010T030000Z%2F20261010T060000Z/);
});

test("createSectionOrderLookup trả đúng vị trí và fallback 99", () => {
  const orderOf = createSectionOrderLookup(["family", "map", "rsvp"]);
  assert.equal(orderOf("family"), 0);
  assert.equal(orderOf("rsvp"), 2);
  assert.equal(orderOf("unknown"), 99);
});
