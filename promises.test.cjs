const { test } = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const {
  seed,
  add,
  addVacation,
  distribute,
  accept,
  search,
  day,
} = require("./.checks/rules");
const { csv, sheet, sample } = require("./.checks/import");
for (const d of [9, 10, 15, 20, 21]) {
  test("Отпуск 10–20 апреля, дежурство " + d + " апреля", () => {
    const db = seed();
    addVacation(db, 1, { start: day(3, 10), end: day(3, 20) });
    add(db, [
      { product: "АИ iOS", version: "9.9", start: day(3, d), end: day(3, d) },
    ]);
    distribute(db);
    assert.equal(db.shifts.at(-1).u, d >= 10 && d <= 20 ? 2 : 1);
  });
}
test("Апрельский пример и однодневный отпуск", () => {
  const db = seed();
  addVacation(db, 1, { start: day(3, 1), end: day(3, 1) });
  add(db, csv(sample));
  distribute(db);
  assert.deepEqual(
    db.shifts.slice(8, 10).map((x) => x.u),
    [2, 1],
  );
  assert.throws(() => add(db, csv(sample)));
});
test("Оба назначения переживают сериализацию, повторное принятие запрещено", () => {
  const db = seed();
  accept(db, db.requests[0], 0);
  const copy = JSON.parse(JSON.stringify(db));
  assert.deepEqual([copy.shifts[2].u, copy.shifts[1].u], [1, 0]);
  assert.throws(() => accept(copy, copy.requests[0], 0));
});
test("Отпуск исключает конфликтующий обмен", () => {
  const db = seed();
  addVacation(db, 1, { start: day(0, 29), end: day(0, 29) });
  assert.throws(() => accept(db, db.requests[0], 0));
});
test("История показывает только 4.2 и обрабатывает пустую выдачу", () => {
  const db = seed();
  db.shifts[2].done = true;
  assert.deepEqual(
    search(db, "").map((x) => x.version),
    ["4.2", "5.1"],
  );
  assert.deepEqual(
    search(db, "4.2").map((x) => x.version),
    ["4.2"],
  );
  assert.deepEqual(search(db, "999"), []);
});
test("XLSX с общим словарём и текстовой версией", async () => {
  const zip = new JSZip();
  zip.file("xl/sharedStrings.xml", "<sst><si><t>АИ</t></si></sst>");
  zip.file(
    "xl/worksheets/sheet1.xml",
    "<worksheet><sheetData>" +
      sample
        .trim()
        .split("\n")
        .slice(0, 2)
        .map(
          (line, i) =>
            "<row>" +
            line
              .split(";")
              .map((x, j) =>
                i === 1 && j === 0
                  ? '<c r="A2" t="s"><v>0</v></c>'
                  : '<c r="' +
                    "ABCDE"[j] +
                    (i + 1) +
                    '" t="inlineStr"><is><t>' +
                    x +
                    "</t></is></c>",
              )
              .join("") +
            "</row>",
        )
        .join("") +
      "</sheetData></worksheet>",
  );
  assert.deepEqual(
    await sheet(await zip.generateAsync({ type: "uint8array" })),
    csv(sample).slice(0, 1),
  );
});

test("В каждом полном круге четыре разные команды", () => {
  const db = seed();
  add(db, csv(sample));
  distribute(db);
  for (const round of [1, 2, 3])
    assert.deepEqual(
      db.shifts
        .filter((x) => x.round === round)
        .map((x) => x.u)
        .sort(),
      [0, 1, 2, 3],
    );
  assert.equal(db.shifts.at(-1).round, 4);
});
