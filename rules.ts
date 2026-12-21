export type Dates = { start: string; end: string };
export type Release = Dates & { product: string; version: string };
export type Shift = Release & {
  id: number;
  u: number | null;
  round: number;
  done: boolean;
  notes?: string;
  changes: string[];
};
export type Request = {
  a: number;
  b: number;
  from: number;
  to: number;
  status: string;
};
export type DB = {
  shifts: Shift[];
  vac: (Dates & { u: number })[];
  requests: Request[];
  log: string[];
};
export const profiles = ["Орбита", "Комета", "Спектр", "Импульс", "Зенит"];
export const products = [
  "АИ iOS",
  "АИ Android",
  "ГИ iOS",
  "ГИ Android",
  "АИО Web",
];
export const queue = [1, 2, 0, 3, 4];
export const pending = "Ожидает ответа";
export const label = (s: Release) => s.product + " " + s.version;
export const owner = (s: Shift) =>
  s.u === null ? "Без назначения" : profiles[s.u];
export const overlap = (a: Dates, b: Dates) =>
  a.start <= b.end && b.start <= a.end;
export const order = (a: Shift, b: Shift) =>
  a.start.localeCompare(b.start) || a.id - b.id;
export const day = (month: number, n: number) =>
  new Date(Date.UTC(2027, month, n)).toISOString().slice(0, 10);
export const fmt = (d: string) => d.split("-").reverse().join(".");
export const period = (s: Dates) =>
  fmt(s.start) + (s.start === s.end ? "" : " — " + fmt(s.end));
export function validateDates(s: Dates) {
  for (const d of [s.start, s.end])
    if (
      !/^20\d\d-\d\d-\d\d$/.test(d) ||
      !Number.isFinite(Date.parse(d)) ||
      !new Date(d).toISOString().startsWith(d)
    )
      throw Error("Проверь даты");
  if (s.start > s.end) throw Error("Начало позже окончания");
}
export function check(s: Release) {
  validateDates(s);
  if (!products.includes(s.product) || !/^\d+(\.\d+){1,3}$/.test(s.version))
    throw Error("Проверь продукт и версию, например АИ iOS и 4.2");
}
export function reason(db: DB, s: Shift, u: number, ignore = [s.id]) {
  if (db.vac.some((v) => v.u === u && overlap(s, v))) return "Отпуск";
  const other = db.shifts.filter((t) => !ignore.includes(t.id) && t.u === u);
  if (other.some((t) => overlap(t, s))) return "Другое дежурство";
  if (other.some((t) => t.round === s.round)) return "Уже в этом круге";
  return "";
}
export function assign(s: Shift, u: number | null) {
  if (s.u === u) return;
  const before = owner(s);
  s.u = u;
  s.changes.push(before + " → " + owner(s));
}
export function distribute(db: DB) {
  let round = Math.max(
    1,
    ...db.shifts.filter((s) => s.u !== null).map((s) => s.round),
  );
  for (const s of db.shifts.filter((s) => s.u === null).sort(order)) {
    if (
      db.shifts.filter((t) => t.round === round && t.u !== null).length ===
      queue.length
    )
      round++;
    s.round = round;
    const u = queue.find((i) => !reason(db, s, i));
    if (u !== undefined) assign(s, u);
  }
}
export function add(db: DB, rows: Release[]) {
  const labels = new Set(db.shifts.map(label));
  for (const row of rows) {
    check(row);
    if (labels.has(label(row))) throw Error("Повтор релиза " + label(row));
    labels.add(label(row));
  }
  for (const row of rows)
    db.shifts.push({
      ...row,
      id: db.shifts.length,
      u: null,
      round: 0,
      done: false,
      changes: [],
    });
}
export function addVacation(db: DB, u: number, dates: Dates) {
  validateDates(dates);
  if (db.vac.some((v) => v.u === u && overlap(v, dates)))
    throw Error("Уже есть отпуск в этот период");
  db.vac.push({ ...dates, u });
}
export function swapError(db: DB, a: Shift, b: Shift) {
  if (
    !a ||
    !b ||
    a.u === null ||
    b.u === null ||
    a.u === b.u ||
    a.done ||
    b.done
  )
    return "Обмен недоступен";
  return reason(db, a, b.u, [a.id, b.id]) || reason(db, b, a.u, [a.id, b.id]);
}
export function stale(db: DB, r: Request) {
  const a = db.shifts[r.a],
    b = db.shifts[r.b];
  return a.u !== r.from || b.u !== r.to || !!swapError(db, a, b);
}
export function accept(db: DB, r: Request, u: number) {
  if (r.status !== pending || r.to !== u || stale(db, r))
    throw Error("График изменился");
  assign(db.shifts[r.a], r.to);
  assign(db.shifts[r.b], r.from);
  r.status = "Обмен принят";
}
export function search(db: DB, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return db.shifts
    .filter(
      (s) =>
        s.done &&
        terms.every((t) =>
          (label(s) + " " + owner(s)).toLowerCase().includes(t),
        ),
    )
    .sort((a, b) => order(b, a));
}
export function seed() {
  const db: DB = { shifts: [], vac: [], requests: [], log: [] };
  const samples: [number, string, number, number][] = [
    [4, "5.1", 4, 8],
    [3, "2.3", 11, 15],
    [0, "4.2", 18, 29],
    [2, "2.4", 20, 23],
    [1, "4.3", 32, 43],
    [0, "4.4", 45, 57],
    [4, "5.2", 53, 62],
    [2, "2.5", 65, 72],
    [1, "4.5", 68, 82],
    [3, "2.6", 76, 89],
  ];
  add(
    db,
    samples.map(([p, version, a, b]) => ({
      product: products[p],
      version,
      start: day(0, a),
      end: day(0, b),
    })),
  );
  db.shifts[0].done = true;
  distribute(db);
  db.requests.push({ a: 4, b: 2, from: 4, to: 0, status: pending });
  return db;
}
