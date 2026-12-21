import { useState } from "react";
import { View, Text, ScrollView, StatusBar, Platform } from "react-native";
import { DB, seed, stale, pending } from "./rules";
import { load, save } from "./storage";
import { B, Row, styles as s, red } from "./ui";
import Home from "./Home";
import About from "./About";

export type Props = {
  db: DB;
  commit: (message: string, edit: (copy: DB) => void) => boolean;
  notify: (message: string) => void;
};
export default function App() {
  const [about, show] = useState(false);
  const [message, notify] = useState("");
  const [db, update] = useState<DB>(() => {
    try {
      return load();
    } catch {
      return seed();
    }
  });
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
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 6,
          backgroundColor: "white",
        }}
      >
        <Row>
          <Text
            style={{ flex: 1, fontSize: 19, fontWeight: "900", color: red }}
          >
            ϟ Release Duty
          </Text>
          <B
            t={about ? "← Главная" : "О приложении"}
            go={() => {
              show(!about);
              notify("");
            }}
          />
        </Row>
      </View>
      {!!message && (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 5,
            backgroundColor: "#FDE5DD",
          }}
        >
          <Row>
            <Text
              accessibilityLiveRegion="polite"
              style={{ flex: 1, color: "#7D231F" }}
            >
              {message}
            </Text>
            <B t="Закрыть" go={() => notify("")} />
          </Row>
        </View>
      )}
      <ScrollView key={String(about)} contentContainerStyle={s.body}>
        {about ? <About {...props} /> : <Home {...props} />}
      </ScrollView>
    </View>
  );
}
