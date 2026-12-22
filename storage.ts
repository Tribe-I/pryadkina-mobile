import store from "expo-sqlite/kv-store";
import { File, Paths } from "expo-file-system";
import { DB, seed } from "./rules";

const legacy = "release-duty.demo.v2";
const key = "release-duty.demo.v3";
const backup = () => new File(Paths.document, key + ".json");
type Snapshot = { revision: number; db: DB };
let revision = 0;

function decode(raw: string): Snapshot {
  const snapshot = JSON.parse(raw);
  const db = snapshot?.db;
  if (
    !Number.isSafeInteger(snapshot?.revision) ||
    snapshot.revision < 0 ||
    ![db?.shifts, db?.requests, db?.vac, db?.log].every(Array.isArray)
  )
    throw Error("Повреждены данные графика");
  return snapshot;
}

export function load(): DB {
  let failed = false;
  const copies: Snapshot[] = [];
  for (const read of [
    () => store.getItemSync(key),
    () => {
      const file = backup();
      return file.exists ? file.textSync() : null;
    },
  ]) {
    try {
      const raw = read();
      if (raw != null) copies.push(decode(raw));
    } catch {
      failed = true;
    }
  }
  const last = copies.sort((a, b) => b.revision - a.revision)[0];
  if (last) {
    revision = last.revision;
    return last.db;
  }
  if (failed) throw Error("Не удалось прочитать сохранённый график");
  const previous = store.getItemSync(legacy);
  revision = 0;
  if (previous == null) return seed();
  return decode(JSON.stringify({ revision, db: JSON.parse(previous) })).db;
}

export function save(db: DB) {
  const raw = JSON.stringify({ revision: ++revision, db });
  let verified = false;
  try {
    store.setItemSync(key, raw);
    verified = store.getItemSync(key) === raw;
  } catch {
    /* The document copy can still persist the change. */
  }
  try {
    const file = backup();
    file.write(raw);
    verified = file.textSync() === raw || verified;
  } catch {
    /* Keep a verified SQLite commit if the file is unavailable. */
  }
  if (!verified)
    throw Error("Не удалось подтвердить сохранение. Открой график заново.");
}
