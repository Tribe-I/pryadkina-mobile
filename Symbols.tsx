import { View } from "react-native";
import { c } from "./theme";

// All paths use the same 24-point coordinate system.
const paths = {
  right: [[9, 5, 16, 12, 9, 19]],
  left: [[15, 5, 8, 12, 15, 19]],
  down: [[5, 9, 12, 16, 19, 9]],
  up: [[5, 15, 12, 8, 19, 15]],
  arrow: [
    [3, 12, 21, 12],
    [14, 5, 21, 12, 14, 19],
  ],
  swap: [
    [2, 7, 21, 7],
    [17, 3, 21, 7, 17, 11],
    [22, 17, 3, 17],
    [7, 13, 3, 17, 7, 21],
  ],
  home: [
    [3, 10, 12, 2, 21, 10, 21, 21, 15, 21, 15, 14, 9, 14, 9, 21, 3, 21, 3, 10],
  ],
  date: [
    [3, 9, 21, 9],
    [7, 2, 7, 6],
    [17, 2, 17, 6],
  ],
  history: [
    [2, 4, 2, 9, 7, 9],
    [12, 7, 12, 12, 16, 14],
  ],
  more: [],
  bolt: [],
  search: [[15, 15, 21, 21]],
  palm: [
    [7, 21, 10, 16, 12, 10],
    [3, 12, 6, 9, 12, 8, 18, 9, 21, 12],
    [4, 6, 8, 5, 12, 8, 15, 4, 19, 3],
    [12, 8, 15, 11, 16, 15],
    [3, 21, 17, 21],
  ],
  team: [
    [2, 20, 2, 17, 4, 14, 7, 13, 11, 13, 14, 15, 15, 18, 15, 20],
    [17, 13, 20, 14, 22, 17, 22, 20],
  ],
  chart: [
    [4, 20, 4, 14],
    [12, 20, 12, 9],
    [20, 20, 20, 4],
  ],
  info: [
    [12, 11, 12, 17],
    [12, 7, 12, 7.2],
  ],
  sliders: [
    [3, 7, 21, 7],
    [3, 17, 21, 17],
    [8, 4, 8, 10],
    [16, 14, 16, 20],
  ],
  peaks: [
    [1, 17, 8, 8, 11, 12, 15, 6, 23, 17],
    [5, 18, 8, 14, 10, 16],
    [13, 13, 15, 10, 17, 13],
  ],
};
export function Icon({
  name,
  size = 22,
  color = c.ink,
  weight = 2,
}: {
  name: keyof typeof paths;
  size?: number;
  color?: string;
  weight?: number;
}) {
  const k = size / 24;
  const lines: number[][] = paths[name];
  return (
    <View
      pointerEvents="none"
      style={{ width: size, height: size, flexShrink: 0 }}
    >
      {(name === "search"
        ? [[2, 2, 15]]
        : name === "info"
          ? [[2, 2, 20]]
          : name === "team"
            ? [
                [5, 3, 7],
                [14, 4, 6],
              ]
            : []
      ).map(([x, y, d]) => (
        <View
          key={x}
          style={{
            position: "absolute",
            left: x * k,
            top: y * k,
            width: d * k,
            height: d * k,
            borderRadius: (d * k) / 2,
            borderWidth: weight * k,
            borderColor: color,
          }}
        />
      ))}
      {name === "bolt" &&
        [0, 1].map((i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              top: i ? 11 * k : 0,
              left: (i ? 6 : 2) * k,
              borderBottomWidth: 13 * k,
              borderLeftWidth: 12 * k,
              borderRightWidth: 2 * k,
              borderColor: "transparent",
              borderBottomColor: color,
              transform: [{ rotate: i ? "180deg" : "0deg" }],
            }}
          />
        ))}
      {name === "date" && (
        <View
          style={{
            position: "absolute",
            top: 4 * k,
            left: 2 * k,
            width: 20 * k,
            height: 18 * k,
            borderRadius: 3 * k,
            borderWidth: weight * k,
            borderColor: color,
          }}
        />
      )}
      {name === "more" &&
        [4, 12, 20].map((x) => (
          <View
            key={x}
            style={{
              position: "absolute",
              top: 10 * k,
              left: (x - 2) * k,
              width: 4 * k,
              height: 4 * k,
              borderRadius: 2 * k,
              backgroundColor: color,
            }}
          />
        ))}
      {name === "history" && (
        <View
          style={{
            position: "absolute",
            left: 2 * k,
            top: 2 * k,
            width: 20 * k,
            height: 20 * k,
            borderRadius: 10 * k,
            borderWidth: weight * k,
            borderColor: color,
            borderLeftColor: "transparent",
          }}
        />
      )}
      {lines.map((path, j) =>
        path.map((x, i) => {
          if (i % 2 || i + 3 >= path.length) return null;
          const y = path[i + 1],
            dx = path[i + 2] - x,
            dy = path[i + 3] - y,
            w = Math.hypot(dx, dy) + weight;
          return (
            <View
              key={j + "-" + i}
              style={{
                position: "absolute",
                left: (x + (dx - w) / 2) * k,
                top: (y + (dy - weight) / 2) * k,
                width: w * k,
                height: weight * k,
                borderRadius: weight * k,
                backgroundColor: color,
                transform: [{ rotate: Math.atan2(dy, dx) + "rad" }],
              }}
            />
          );
        }),
      )}
    </View>
  );
}
