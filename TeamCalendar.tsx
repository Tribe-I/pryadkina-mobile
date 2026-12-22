import { tone } from "./Controls";
import { c, tones, accents } from "./theme";
import { Pressable, Text, View } from "react-native";
import { day, fmt, label, owner, period, Shift } from "./rules";
import { red, ink } from "./ui";

export function TeamCalendar({
  m,
  shifts,
  user,
  date,
  select,
  open,
}: {
  m: number;
  shifts: Shift[];
  user: number;
  date: string;
  select: (d: string) => void;
  open: (x: Shift) => void;
}) {
  const first = day(m, 1),
    last = day(m + 1, 0);
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const count = Number(last.slice(-2));
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row" }}>
        {"Пн Вт Ср Чт Пт Сб Вс".split(" ").map((d) => (
          <Text
            key={d}
            style={{ flex: 1, textAlign: "center", color: c.muted }}
          >
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: Math.ceil((offset + count) / 7) }, (_, week) => {
        const start = 1 - offset + week * 7;
        const days = Array.from({ length: 7 }, (_, i) => day(m, start + i));
        const lanes: { x: Shift; l: number; r: number }[][] = [];
        for (const x of shifts) {
          const l = days.findIndex(
            (d) => d >= first && d <= last && d >= x.start && d <= x.end,
          );
          if (l < 0) continue;
          let r = l;
          while (r < 6 && days[r + 1] <= last && days[r + 1] <= x.end) r++;
          let lane = lanes.find((row) => row[row.length - 1].r < l);
          if (!lane) {
            lane = [];
            lanes.push(lane);
          }
          lane.push({ x, l, r });
        }
        return (
          <View
            key={week}
            style={{ gap: 3, borderTopWidth: 1, borderColor: c.line }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                bottom: -6,
                left: 0,
                right: 0,
                flexDirection: "row",
              }}
            >
              {days.map((d, i) => (
                <View
                  key={d}
                  style={{
                    flex: 1,
                    borderLeftWidth: i ? 0.5 : 0,
                    borderColor: c.line,
                  }}
                />
              ))}
            </View>
            <View style={{ flexDirection: "row" }}>
              {days.map((d, i) =>
                d < first || d > last ? (
                  <View key={d} style={{ flex: 1 }} />
                ) : (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={fmt(d)}
                    onPress={() => select(d)}
                    style={{
                      flex: 1,
                      paddingVertical: 6,
                      borderRadius: 18,
                      backgroundColor: d === date ? red : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        textAlign: "center",
                        fontWeight: "600",
                        color: d === date ? c.white : ink,
                      }}
                    >
                      {start + i}
                    </Text>
                  </Pressable>
                ),
              )}
            </View>
            {lanes.map((row, i) => (
              <View key={i} style={{ height: 24 }}>
                {row.map(({ x, l, r }) => {
                  const mine = x.u === user;
                  return (
                    <Pressable
                      key={x.id}
                      accessibilityRole="button"
                      accessibilityLabel={[
                        label(x),
                        owner(x),
                        period(x),
                        mine ? "Моё дежурство" : "",
                        x.done ? "Завершён" : "",
                      ].join(" ")}
                      onPress={() => open(x)}
                      style={{
                        position: "absolute",
                        left: `${(l * 100) / 7}%`,
                        right: `${((6 - r) * 100) / 7}%`,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: mine ? 1.5 : 1,
                        borderColor: mine ? red : "transparent",
                        backgroundColor: tones[tone(x, user)],
                        justifyContent: "center",
                        paddingHorizontal: r === l ? 2 : r - l === 1 ? 5 : 10,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                        style={{
                          fontWeight: "600",
                          fontSize: 12,
                          color: accents[tone(x, user)],
                        }}
                      >
                        {x.done ? "✓ " : ""}
                        {l === r
                          ? x.version
                          : label(x) + (r - l >= 2 ? " · " + owner(x) : "")}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        );
      })}
      <Text style={{ fontSize: 12, color: c.muted }}>
        Красная рамка — моё дежурство
      </Text>
    </View>
  );
}
