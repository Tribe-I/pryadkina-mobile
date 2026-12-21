import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import { check, type Release } from "./rules";
const strings = (value: any): string =>
  value == null
    ? ""
    : typeof value === "object"
      ? Object.entries(value)
          .filter(([k]) => !k.startsWith("@"))
          .map(([, v]) => strings(v))
          .join("")
      : String(value);
const many = (v: any): any[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
export async function sheet(bytes: Uint8Array) {
  if (bytes.length > 2000000) throw Error("Файл больше 2 МБ");
  const zip = await JSZip.loadAsync(bytes);
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    removeNSPrefix: true,
    processEntities: false,
  });
  async function xml(path: string) {
    const file = zip.file(path);
    if (!file) return;
    if ((file as any)._data.uncompressedSize > 5000000)
      throw Error("Слишком большой лист");
    const text = await file.async("string");
    if (text.length > 5000000 || /<!DOCTYPE/i.test(text))
      throw Error("Недопустимый формат XML");
    return parser.parse(text);
  }
  const dict = many((await xml("xl/sharedStrings.xml"))?.sst?.si).map(strings);
  const rows = many(
    (await xml("xl/worksheets/sheet1.xml"))?.worksheet?.sheetData?.row,
  );
  return parseRows(
    rows.map((row) => {
      const cells = Array(5).fill("");
      for (const c of many(row.c)) {
        const col = /^([A-E])\d+$/.exec(c["@_r"])?.[1];
        if (col)
          cells["ABCDE".indexOf(col)] =
            c["@_t"] === "s" ? dict[Number(c.v)] : strings(c.v ?? c.is);
      }
      return cells;
    }),
  );
}
export function csv(text: string) {
  const sep = text.split("\n")[0].includes(";") ? ";" : ",";
  return parseRows(
    text
      .split(/\r?\n/)
      .map((line) =>
        line.split(sep).map((x) => x.trim().replace(/^"|"$/g, "")),
      ),
  );
}
function parseRows(rows: string[][]): Release[] {
  const norm = (x: string) =>
    /^\d{5}$/.test(x)
      ? new Date((Number(x) - 25569) * 86400000).toISOString().slice(0, 10)
      : x?.replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, "$3-$2-$1");
  if (rows.shift()?.join(";") !== "Продукт;Платформа;Версия;Начало;Конец")
    throw Error("Нужны столбцы Продукт, Платформа, Версия, Начало, Конец");
  const result = rows
    .filter((r) => r.some(Boolean))
    .map(([p, os, version, a, b], i) => {
      const row = {
        product: p + " " + os,
        version,
        start: norm(a),
        end: norm(b),
      };
      try {
        check(row);
      } catch {
        throw Error("Проверь строку " + (i + 2));
      }
      return row;
    });
  if (!result.length || result.length > 250)
    throw Error("Нужно от 1 до 250 релизов");
  return result;
}
export const sample =
  "Продукт;Платформа;Версия;Начало;Конец\nАИ;iOS;4.6;2027-04-01;2027-04-13\nГИ;Android;2.7;2027-04-05;2027-04-15\nАИО;Web;5.3;2027-04-12;2027-04-24\nАИ;Android;4.7;2027-04-16;2027-04-29\nГИ;iOS;2.8;2027-04-19;2027-05-04\n";
