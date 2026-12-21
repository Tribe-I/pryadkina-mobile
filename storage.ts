import store from "expo-sqlite/kv-store";
import { DB, seed } from "./rules";
const key = "release-duty.demo.v1";
export function load(): DB {
  const value = store.getItemSync(key);
  return value ? JSON.parse(value) : seed();
}
export function save(db: DB) {
  store.setItemSync(key, JSON.stringify(db));
}
