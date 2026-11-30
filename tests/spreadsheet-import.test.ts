import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCsvToTabText } from "../lib/spreadsheet-import.ts";

test("normalizeCsvToTabText chuyển CSV UTF-8 BOM + dấu ngoặc kép sang TSV chuẩn", () => {
  const csv = [
    '\uFEFF"Tên khách mời",Vai vế,Số bàn',
    '"Nguyễn, Minh Anh",Bạn thân,Bàn 01',
    'Anh Tuấn & Chị Mai;Đồng nghiệp;Bàn 02',
    "",
  ].join("\r\n");

  const tsv = normalizeCsvToTabText(csv);
  const lines = tsv.split("\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[0], "Tên khách mời\tVai vế\tSố bàn");
  assert.equal(lines[1], "Nguyễn, Minh Anh\tBạn thân\tBàn 01");
  assert.equal(lines[2], "Anh Tuấn & Chị Mai\tĐồng nghiệp\tBàn 02");
});
