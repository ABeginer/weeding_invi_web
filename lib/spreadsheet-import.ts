/**
 * Đọc file `.csv`, `.tsv`, `.txt` hoặc `.xlsx` thành chuỗi các dòng phân tách bằng Tab
 * để tái sử dụng thẳng bộ `parseBulkGuestInput` hiện có (0 phụ thuộc thư viện nặng).
 */
export async function readSpreadsheetFileToTabText(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xlsx")) {
    const buffer = new Uint8Array(await file.arrayBuffer());
    return await parseXlsxToTabText(buffer);
  }
  const text = await file.text();
  return normalizeCsvToTabText(text);
}

/**
 * Chuyển CSV (hỗ trợ dấu ngoặc kép & BOM UTF-8) sang TSV cho `parseBulkGuestInput`.
 */
export function normalizeCsvToTabText(raw: string): string {
  const cleaned = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = cleaned.split("\n");
  const out: string[] = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    // Nếu dòng đã dùng tab thì giữ nguyên
    if (line.includes("\t")) {
      out.push(line);
      continue;
    }
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === "," || ch === ";") {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    out.push(cells.join("\t"));
  }

  return out.join("\n");
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractColumnIndex(cellRef: string): number {
  const letters = cellRef.replace(/[^A-Z]/gi, "").toUpperCase();
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

/**
 * Giải nén `.xlsx` bằng `fflate` (đã có sẵn trong project) để đọc Sheet 1.
 */
export async function parseXlsxToTabText(bytes: Uint8Array): Promise<string> {
  const { unzipSync, strFromU8 } = await import("fflate");
  const files = unzipSync(bytes);
  const sharedStringsRaw = files["xl/sharedStrings.xml"]
    ? strFromU8(files["xl/sharedStrings.xml"])
    : "";

  const sharedStrings: string[] = [];
  if (sharedStringsRaw) {
    const siMatches = sharedStringsRaw.matchAll(/<si[^>]*>([\s\S]*?)<\/si>/g);
    for (const match of siMatches) {
      const inner = match[1];
      const parts: string[] = [];
      for (const tMatch of inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)) {
        parts.push(decodeXmlEntities(tMatch[1]));
      }
      sharedStrings.push(parts.join(""));
    }
  }

  const sheetEntry =
    files["xl/worksheets/sheet1.xml"] ??
    Object.entries(files).find(([k]) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))?.[1];
  if (!sheetEntry) {
    throw new Error("Không tìm thấy trang tính hợp lệ trong file Excel.");
  }

  const sheetXml = strFromU8(sheetEntry);
  const rows: string[] = [];
  const rowMatches = sheetXml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g);

  for (const rowMatch of rowMatches) {
    const rowXml = rowMatch[1];
    const cells: string[] = [];
    const cellMatches = rowXml.matchAll(
      /<c\b([^>]*)>([\s\S]*?)<\/c>/g,
    );
    for (const cellMatch of cellMatches) {
      const attrs = cellMatch[1];
      const body = cellMatch[2];
      const refMatch = attrs.match(/\br="([A-Z]+\d+)"/i);
      const typeMatch = attrs.match(/\bt="([^"]+)"/i);
      const colIdx = refMatch ? extractColumnIndex(refMatch[1]) : cells.length;
      const cellType = typeMatch?.[1] ?? "";

      let value = "";
      if (cellType === "inlineStr") {
        const tMatch = body.match(/<t[^>]*>([\s\S]*?)<\/t>/);
        value = tMatch ? decodeXmlEntities(tMatch[1]) : "";
      } else {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        const rawVal = vMatch ? decodeXmlEntities(vMatch[1]) : "";
        if (cellType === "s") {
          const sIdx = parseInt(rawVal, 10);
          value = Number.isFinite(sIdx) ? (sharedStrings[sIdx] ?? "") : "";
        } else {
          value = rawVal;
        }
      }

      while (cells.length < colIdx) cells.push("");
      cells[colIdx] = value.trim();
    }

    if (cells.some((c) => c.length > 0)) {
      rows.push(cells.join("\t"));
    }
  }

  return rows.join("\n");
}

/**
 * Tải xuống file mẫu CSV chuẩn UTF-8 BOM (mở đẹp bằng Excel trên Windows/Mac/Mobile).
 */
export function downloadGuestTemplateCsv(): void {
  const sample = [
    "Tên khách mời,Vai vế,Số bàn",
    "Nguyễn Minh Anh,Bạn thân,Bàn 01",
    "Anh Tuấn & Chị Mai,Đồng nghiệp,Bàn 02",
    "Chú Bảy cùng Gia đình,Cô / Chú,Bàn 05",
  ].join("\r\n");

  const blob = new Blob([`\uFEFF${sample}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mau-danh-sach-khach-moi-inviwedd.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
