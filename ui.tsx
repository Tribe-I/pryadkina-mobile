import { Pressable, StyleSheet, Text, View } from "react-native";
import { useState, type ReactNode } from "react";
import { day, fmt } from "./rules";
export const ink = "#192137",
  red = "#C62C25",
  paper = "#F2F4F8";
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  body: {
    padding: 16,
    gap: 14,
    paddingBottom: 80,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 7, alignItems: "center" },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    color: ink,
    letterSpacing: -0.6,
  },
  h: { color: ink, fontSize: 18, fontWeight: "700" },
  text: { color: "#48556B", fontSize: 15, lineHeight: 21 },
  tag: { color: red, fontWeight: "700", fontSize: 12, letterSpacing: 1 },
  card: { backgroundColor: "white", padding: 16, borderRadius: 18, gap: 11 },
  btn: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 13,
    backgroundColor: "#E6EAF2",
    maxWidth: "100%",
  },
  btnText: { fontWeight: "600", color: ink, fontSize: 14, textAlign: "center" },
  hero: { backgroundColor: ink, borderRadius: 20, padding: 19, gap: 9 },
});
export function B({
  t,
  go,
  on = false,
  hot = false,
}: {
  t: string;
  go: () => void;
  on?: boolean;
  hot?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={go}
      style={({ pressed }) => [
        styles.btn,
        (hot || on) && { backgroundColor: hot ? red : ink },
        pressed && { opacity: 0.62 },
      ]}
    >
      <Text style={[styles.btnText, (on || hot) && { color: "white" }]}>
        {t}
      </Text>
    </Pressable>
  );
}
export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}
export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}
export function P({ children }: { children: ReactNode }) {
  return <Text style={styles.text}>{children}</Text>;
}
export function H({ children }: { children: ReactNode }) {
  return <Text style={styles.h}>{children}</Text>;
}
export const months =
  "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(
    " ",
  );
export const monthOf = (date: string) =>
  (+date.slice(0, 4) - 2027) * 12 + Number(date.slice(5, 7)) - 1;
export function Month({ m, set }: { m: number; set: (m: number) => void }) {
  return (
    <Row>
      <B t="‹" go={() => set(Math.max(-324, m - 1))} />
      <H>
        {months[((m % 12) + 12) % 12]} {2027 + Math.floor(m / 12)}
      </H>
      <B t="›" go={() => set(Math.min(875, m + 1))} />
    </Row>
  );
}
export function Grid({
  m,
  select,
  marked,
}: {
  m: number;
  select: (d: string) => void;
  marked: (d: string) => boolean;
}) {
  const start = (new Date(day(m, 1)).getUTCDay() + 6) % 7;
  const size = +day(m + 1, 0).slice(-2);
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((x) => (
        <Text
          key={x}
          style={{ width: "14.28%", textAlign: "center", color: "#556379" }}
        >
          {x}
        </Text>
      ))}
      {Array.from({ length: start + size }, (_, i) => {
        const n = i - start + 1,
          d = day(m, n);
        return n < 1 ? (
          <View key={i} style={{ width: "14.28%" }} />
        ) : (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={fmt(d)}
            onPress={() => select(d)}
            style={{ width: "14.28%", height: 42, justifyContent: "center" }}
          >
            <Text
              style={{
                textAlign: "center",
                paddingVertical: 7,
                color: marked(d) ? red : ink,
                backgroundColor: marked(d) ? "#FFE7E2" : "white",
                borderRadius: 10,
                fontWeight: "600",
              }}
            >
              {n}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function DatesField({
  a,
  b,
  set,
}: {
  a: string;
  b: string;
  set: (a: string, b: string) => void;
}) {
  const [mode, pick] = useState(0),
    [m, change] = useState(monthOf(a));
  return (
    <>
      <Row>
        {[a, b].map((d, i) => (
          <B
            key={i}
            t={(i ? "По " : "С ") + fmt(d)}
            on={mode === i + 1}
            go={() => {
              pick(mode === i + 1 ? 0 : i + 1);
              change(monthOf(d));
            }}
          />
        ))}
      </Row>
      {mode > 0 && (
        <>
          <Month m={m} set={change} />
          <Grid
            m={m}
            marked={(d) => a <= d && d <= b}
            select={(d) => {
              if (mode === 1) set(d, d > b ? d : b);
              else set(d < a ? d : a, d);
              pick(0);
            }}
          />
        </>
      )}
    </>
  );
}
export function Keypad({
  value,
  set,
}: {
  value: string;
  set: (s: string) => void;
}) {
  return (
    <>
      <H>{value || "Введите версию"}</H>
      <Row>
        {"1234567890.".split("").map((k) => (
          <B key={k} t={k} go={() => set((value + k).slice(0, 24))} />
        ))}
        <B t="⌫" go={() => set(value.slice(0, -1))} />
        <B t="Очистить" go={() => set("")} />
      </Row>
    </>
  );
}
