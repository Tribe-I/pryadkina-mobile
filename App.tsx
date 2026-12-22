import { c } from "./theme";
import { useState } from "react";
import { View, Text, StatusBar, Platform } from "react-native";
import { DB, stale, pending } from "./rules";
import { load, save } from "./storage";
import { B, Row, styles as s } from "./ui";
import Home from "./Home";

export type Props = {
  db: DB;
  commit: (message: string, edit: (copy: DB) => void) => boolean;
  notify: (message: string) => void;
};
export default function App() {
  const [message, notify] = useState("");
  function readSchedule(): DB | null {
    try {
      return load();
    } catch {
      return null;
    }
  }
  const [db, update] = useState<DB | null>(readSchedule);
  if (!db)
    return (
      <View
        style={[s.page, { padding: 24, justifyContent: "center", gap: 16 }]}
      >
        <Text style={s.h}>Не удалось открыть график</Text>
        <Text style={s.text}>
          Сохранённые данные не изменены. Разблокируй телефон и попробуй снова.
        </Text>
        <B t="Повторить" go={() => update(readSchedule())} />
      </View>
    );
  function commit(message: string, edit: (copy: DB) => void) {
    try {
      const copy: DB = JSON.parse(JSON.stringify(db));
      edit(copy);
      for (const r of copy.requests)
        if (r.status === pending && stale(copy, r))
          r.status = "Отменён из-за изменения графика";
      copy.log = [message, ...copy.log].slice(0, 20);
      save(copy);
      update(copy);
      notify(message);
      return true;
    } catch (e) {
      notify(e instanceof Error ? e.message : "Не удалось сохранить");
      return false;
    }
  }
  const props = { db, commit, notify };
  return (
    <View
      style={[
        s.page,
        {
          paddingTop:
            Platform.OS === "ios" ? 60 : (StatusBar.currentHeight ?? 32) + 6,
        },
      ]}
    >
      {!!message && (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 5,
            backgroundColor: c.peach,
          }}
        >
          <Row>
            <Text
              accessibilityLiveRegion="polite"
              style={{ flex: 1, color: c.warning }}
            >
              {message}
            </Text>
            <B t="Закрыть" go={() => notify("")} />
          </Row>
        </View>
      )}
      <Home {...props} />
    </View>
  );
}
