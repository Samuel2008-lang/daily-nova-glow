import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";

export type DataExportFormat = "pdf" | "text" | "json";

const safeName = (name: string) =>
  name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "dailynova-export";

const WIN_ANSI_SPECIAL: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85,
  "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a,
  "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92,
  "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97,
  "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c,
  "ž": 0x9e, "Ÿ": 0x9f,
};

const ascii = (value: string) => new TextEncoder().encode(value);

const concatBytes = (parts: Uint8Array[]): Uint8Array => {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
};

const encodePdfLiteral = (value: string): Uint8Array => {
  const bytes: number[] = [];
  for (const character of value) {
    const point = character.codePointAt(0) ?? 0x3f;
    const byte = point <= 0x7f
      ? point
      : point >= 0xa0 && point <= 0xff
        ? point
        : WIN_ANSI_SPECIAL[character] ?? 0x3f;
    if (byte === 0x28 || byte === 0x29 || byte === 0x5c) bytes.push(0x5c);
    bytes.push(byte);
  }
  return Uint8Array.from(bytes);
};

export const createPdfBlob = (text: string): Blob => {
  const wrappedLines = text.replace(/\r\n?/g, "\n").split("\n").flatMap((line) => {
    const characters = Array.from(line);
    if (characters.length === 0) return [""];
    const chunks: string[] = [];
    for (let index = 0; index < characters.length; index += 92) {
      chunks.push(characters.slice(index, index + 92).join(""));
    }
    return chunks;
  });
  const pageLines: string[][] = [];
  for (let index = 0; index < wrappedLines.length; index += 48) {
    pageLines.push(wrappedLines.slice(index, index + 48));
  }
  if (pageLines.length === 0) pageLines.push([""]);

  const fontId = 3 + pageLines.length * 2;
  const objects: Uint8Array[] = [];
  objects.push(ascii("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"));
  const kids = pageLines.map((_, index) => `${3 + index * 2} 0 R`).join(" ");
  objects.push(ascii(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pageLines.length} >>\nendobj\n`));

  pageLines.forEach((lines, index) => {
    const pageId = 3 + index * 2;
    const contentId = pageId + 1;
    objects.push(ascii(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    ));

    const streamParts: Uint8Array[] = [
      ascii("BT\n/F1 10 Tf\n50 760 Td\n14 TL\n"),
    ];
    for (const line of lines) {
      streamParts.push(ascii("("), encodePdfLiteral(line), ascii(") Tj\n0 -14 Td\n"));
    }
    streamParts.push(ascii("ET\n"));
    const stream = concatBytes(streamParts);
    objects.push(concatBytes([
      ascii(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n`),
      stream,
      ascii("endstream\nendobj\n"),
    ]));
  });

  objects.push(ascii(`${fontId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`));

  const header = ascii("%PDF-1.4\n");
  const offsets: number[] = [0];
  let currentOffset = header.length;
  for (const object of objects) {
    offsets.push(currentOffset);
    currentOffset += object.length;
  }

  const xrefOffset = currentOffset;
  const xref = [
    `xref\n0 ${objects.length + 1}\n`,
    "0000000000 65535 f \n",
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  ].join("");

  return new Blob([concatBytes([header, ...objects, ascii(xref)])], { type: "application/pdf" });
};

const writeOrDownload = async (blob: Blob, filename: string) => {
  if (Capacitor.isNativePlatform()) {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    await Filesystem.writeFile({ path: filename, data, directory: Directory.Documents });
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

export const exportData = async (data: unknown, format: DataExportFormat, baseName: string) => {
  const json = JSON.stringify(data, null, 2);
  const text = typeof data === "string" ? data : json;
  const blob = format === "pdf"
    ? createPdfBlob(text)
    : new Blob([format === "json" ? json : text], { type: format === "json" ? "application/json" : "text/plain;charset=utf-8" });
  const extension = format === "pdf" ? "pdf" : format === "json" ? "json" : "txt";
  await writeOrDownload(blob, `${safeName(baseName)}.${extension}`);
};
