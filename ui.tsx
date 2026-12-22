import { Icon } from "./Symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useState, type ReactNode } from "react";
import { day, fmt } from "./rules";
import { c, radius, shadow } from "./theme";
export const { ink, red, paper } = c;
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  body: {
    padding: 12,
    gap: 12,
    paddingBottom: 24,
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
  text: { color: c.muted, fontSize: 15, lineHeight: 21 },
  tag: { color: red, fontWeight: "700", fontSize: 12, letterSpacing: 1 },
  card: {
    backgroundColor: c.white,
    padding: 14,
    borderRadius: radius.card,
    gap: 11,
    ...shadow,
  },
  btn: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: c.mist,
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
        (hot || on) && { backgroundColor: hot ? red : c.soft },
        pressed && { opacity: 0.62 },
      ]}
    >
      <Text
        style={[
          styles.btnText,
          on && { color: c.strong },
          hot && { color: c.white },
        ]}
      >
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
      <Text
        style={[styles.title, { fontSize: 21, flex: 1 }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {months[((m % 12) + 12) % 12]} {2027 + Math.floor(m / 12)}
      </Text>
      {[-1, 1].map((n) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={n < 0 ? "Предыдущий месяц" : "Следующий месяц"}
          key={n}
          hitSlop={4}
          onPress={() => set(Math.max(-324, Math.min(875, m + n)))}
          style={{
            width: 34,
            height: 34,
            borderRadius: 19,
            backgroundColor: c.mist,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={n < 0 ? "left" : "right"} size={18} weight={3} />
        </Pressable>
      ))}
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
          style={{ width: "14.28%", textAlign: "center", color: c.muted }}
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
                backgroundColor: marked(d) ? c.soft : c.white,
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
