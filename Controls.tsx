import { Icon } from "./Symbols";
import { Text, View, Pressable } from "react-native";
import { c, tones, accents, radius, shadow } from "./theme";
import { profiles, Shift } from "./rules";
export const titles = [
  "Обзор",
  "Календарь",
  "Обмены",
  "Отпуска",
  "История",
  "Команда",
  "Статистика",
  "Ещё",
  "О приложении",
];
export function Avatar({ id }: { id: number }) {
  return (
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: id ? tones[id] : c.red,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text
        style={{
          color: id ? accents[id] : c.white,
          fontWeight: "700",
          fontSize: 18,
        }}
      >
        {profiles[id][0]}
      </Text>
    </View>
  );
}
export function Segment({
  items,
  index,
  select,
}: {
  items: string[];
  index: number;
  select: (i: number) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        borderRadius: radius.pill,
        padding: 3,
        backgroundColor: c.control,
      }}
    >
      {items.map((name, i) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: index === i }}
          onPress={() => select(i)}
          key={name}
          style={[
            {
              flex: 1,
              minHeight: 36,
              justifyContent: "center",
              borderRadius: radius.pill,
            },
            index === i && { backgroundColor: c.white, ...shadow },
          ]}
        >
          <Text
            style={{
              fontWeight: index === i ? "600" : "400",
              textAlign: "center",
              color: index === i ? c.ink : c.muted,
            }}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Navigation({
  tab,
  go,
}: {
  tab: number;
  go: (i: number) => void;
}) {
  const ids = [0, 1, 2, 4, 7];
  return (
    <View
      style={{
        marginHorizontal: 10,
        marginBottom: 30,
        padding: 5,
        borderRadius: radius.pill,
        flexDirection: "row",
        backgroundColor: c.white,
        ...shadow,
      }}
    >
      {ids.map((i) => {
        const selected = (ids.includes(tab) ? tab : 7) === i,
          color = selected ? c.red : c.muted;
        return (
          <Pressable
            key={i}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => go(i)}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              minHeight: 54,
              borderRadius: radius.pill,
              backgroundColor: selected ? c.soft : c.white,
            }}
          >
            <View style={{ height: 27, justifyContent: "center" }}>
              <Icon
                name={
                  i === 0
                    ? "home"
                    : i === 1
                      ? "date"
                      : i === 2
                        ? "swap"
                        : i === 4
                          ? "history"
                          : "more"
                }
                size={23}
                weight={2.2}
                color={color}
              />
            </View>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{
                color,
                fontSize: 11,
                fontWeight: selected ? "600" : "400",
              }}
            >
              {titles[i]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function shortPeriod(x: Pick<Shift, "start" | "end">) {
  const format = (d: string) =>
    Number(d.slice(-2)) +
    " " +
    "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(
      " ",
    )[Number(d.slice(5, 7)) - 1];
  if (x.start === x.end) return format(x.start);
  return (
    (x.start.slice(0, 7) === x.end.slice(0, 7)
      ? Number(x.start.slice(-2))
      : format(x.start)) +
    "–" +
    format(x.end)
  );
}
export function tone(x: Shift, user: number) {
  return x.u === user
    ? 0
    : x.product.startsWith("ГИ")
      ? 1
      : x.product.startsWith("АИО")
        ? 3
        : 2;
}
