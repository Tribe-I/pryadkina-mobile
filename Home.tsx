import { Icon } from "./Symbols";
import { Fragment, useRef, useState } from "react";
import { TeamCalendar } from "./TeamCalendar";
import {
  ScrollView,
  Image,
  Pressable,
  Text,
  View,
  Linking,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Picker from "expo-document-picker";
import { File } from "expo-file-system";
import type { Props } from "./App";
import {
  Shift,
  Release,
  profiles,
  products,
  queue,
  add,
  addVacation,
  accept,
  assign,
  check,
  day,
  distribute,
  label,
  order,
  overlap,
  owner,
  pending,
  period,
  reason,
  search,
  swapError,
} from "./rules";
import { csv, sheet, sample } from "./import";
import {
  B,
  H,
  P,
  Row,
  Card,
  Month,
  Keypad,
  DatesField,
  months,
  monthOf,
  styles as s,
} from "./ui";

import About from "./About";
import {
  Avatar,
  Navigation,
  Segment,
  titles,
  shortPeriod,
  tone,
} from "./Controls";
import { c, tones, accents, radius, shadow } from "./theme";
const badge = {
  alignSelf: "flex-start",
  fontSize: 13,
  fontWeight: "600",
  paddingVertical: 4,
  paddingHorizontal: 9,
  borderRadius: radius.pill,
  overflow: "hidden",
} as const;
const inMonth =
  "январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре".split(
    " ",
  );
const empty = {
  product: products[0],
  version: "",
  start: day(0, 1),
  end: day(0, 1),
};
export default function Home({ db, commit, notify }: Props) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [menu, profileMenu] = useState(false),
    [personal, onlyMine] = useState(false),
    [outgoing, direction] = useState(false),
    [admin, manage] = useState(false),
    [filters, tune] = useState(-1),
    [keys, keypad] = useState(false);
  const [user, choose] = useState(0),
    [tab, show] = useState(0),
    [detail, expand] = useState(-1);
  const [month, change] = useState(0),
    [date, filterDay] = useState(""),
    [grid, toggle] = useState(true);
  const [edit, editing] = useState<number | null>(null),
    [draft, set] = useState<Release>(empty),
    [person, pick] = useState<number | null>(null);
  const [rows, preview] = useState<Release[]>([]),
    [query, type] = useState(""),
    [product, filter] = useState(""),
    [who, by] = useState(-1);
  const [range, between] = useState(false),
    [offer, propose] = useState(-1);
  const shifts = [...db.shifts].sort(order),
    mine = shifts.filter((x) => x.u === user && !x.done);
  const active = db.requests.filter(
    (r) => r.to === user && r.status === pending,
  );
  const clashes = shifts.filter(
    (x) =>
      !x.done &&
      x.u !== null &&
      (!user || x.u === user) &&
      db.vac.some((v) => v.u === x.u && overlap(x, v)),
  );
  function go(i: number) {
    scroll.current?.scrollTo({ y: 0, animated: false });
    profileMenu(false);
    manage(false);
    direction(false);
    tune(-1);
    keypad(false);
    show(i);
    expand(-1);
    editing(null);
    propose(-1);
    preview([]);
    filterDay("");
    notify("");
    between(false);
    set({ ...empty, start: day(month, 1), end: day(month, 1) });
  }
  function jump(d: string) {
    go(1);
    change(monthOf(d));
    toggle(false);
  }
  const dates = (
    <DatesField
      key={tab + "-" + edit}
      a={draft.start}
      b={draft.end}
      set={(start, end) => set({ ...draft, start, end })}
    />
  );
  function saveRelease() {
    const ok = commit("Сохранён " + label(draft), (d) => {
      if (edit === -1) return add(d, [draft]);
      if (edit === null) return;
      check(draft);
      const x = d.shifts[edit];
      Object.assign(x, draft);
      if (person !== null) {
        if (!x.round) throw Error("Сначала запусти распределение");
        const why = reason(d, x, person);
        if (why) throw Error(why);
      }
      assign(x, person);
      for (const r of d.requests)
        if (r.status === pending && [r.a, r.b].includes(x.id))
          r.status = "График изменился";
    });
    if (ok) jump(draft.start);
  }
  async function upload() {
    try {
      const result = await Picker.getDocumentAsync({
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0],
        file = new File(asset.uri);
      if (file.size > 2e6) throw Error("Файл больше 2 МБ");
      if (!/\.(xlsx|csv)$/i.test(asset.name))
        throw Error("Выбери CSV или XLSX");
      preview(
        /\.xlsx$/i.test(asset.name)
          ? await sheet(await file.bytes())
          : csv(await file.text()),
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : "Не удалось открыть файл");
    }
  }
  async function paste(id: number) {
    try {
      const url = (await Clipboard.getStringAsync()).trim();
      if (!/^https:\/\/[^/\s]+/i.test(url) || !new URL(url).hostname)
        throw Error();
      commit("Ссылка сохранена", (d) => {
        d.shifts[id].notes = url;
      });
    } catch {
      notify("Скопируй тестовую HTTPS-ссылку и повтори");
    }
  }
  function item(x: Shift) {
    const open = detail === x.id;
    const canSend = (y: Shift) =>
      !swapError(db, x, y) &&
      !db.requests.some(
        (r) =>
          r.status === pending &&
          [r.a, r.b].some((id) => id === x.id || id === y.id),
      );
    const options = shifts.filter(canSend);
    const text =
      label(x) +
      " · " +
      period(x) +
      " · " +
      owner(x) +
      (x.notes ? " · " + x.notes : "");
    return (
      <View
        key={x.id}
        style={
          tab === 1
            ? {
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: radius.tile,
                padding: 10,
                gap: 10,
              }
            : s.card
        }
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => {
            expand(open ? -1 : x.id);
            propose(-1);
          }}
          style={{ flexDirection: "row", gap: 10, alignItems: "center" }}
        >
          <View
            style={{
              width: 4,
              height: 38,
              borderRadius: 2,
              backgroundColor: accents[tone(x, user)],
            }}
          />
          <View style={{ flex: 1 }}>
            <Text style={s.h}>{label(x)}</Text>
            <P>{owner(x)}</P>
          </View>
          <View style={{ maxWidth: "44%" }}>
            <P>{shortPeriod(x)}</P>
            {x.done && (
              <Text
                style={[badge, { backgroundColor: c.green, color: c.forest }]}
              >
                ✓ Завершён
              </Text>
            )}
          </View>
          <Icon name={open ? "up" : "right"} size={16} color={c.muted} />
        </Pressable>
        {open && (
          <P>
            {period(x)} ·{" "}
            {x.done ? "Завершён" : x.round ? "Круг " + x.round : "Новый релиз"}
          </P>
        )}
        {open && (
          <>
            {x.changes.map((c, i) => (
              <P key={i}>{c}</P>
            ))}
            {x.done ? (
              <>
                <P>{text}</P>
                <B
                  t="Скопировать сообщение"
                  go={() =>
                    Clipboard.setStringAsync(text)
                      .then(() => notify("Скопировано"))
                      .catch(() => notify("Буфер обмена недоступен"))
                  }
                />
                {!!x.notes && (
                  <B
                    t="Открыть Release Notes ↗"
                    go={() =>
                      Linking.openURL(x.notes!).catch(() =>
                        notify("Не удалось открыть ссылку"),
                      )
                    }
                  />
                )}
                {(!user || user === x.u) && (
                  <B t="Вставить ссылку из буфера" go={() => paste(x.id)} />
                )}
              </>
            ) : (
              <>
                {x.u === user && (
                  <>
                    <B
                      hot
                      t="Выполнено"
                      go={() =>
                        commit("Завершён " + label(x), (d) => {
                          d.shifts[x.id].done = true;
                        })
                      }
                    />
                    <B
                      t="Предложить обмен"
                      go={() => propose(offer === x.id ? -1 : x.id)}
                    />
                    {offer === x.id &&
                      (options.length ? (
                        options.map((y) => (
                          <B
                            key={y.id}
                            t={
                              "Запросить " +
                              label(y) +
                              " · " +
                              owner(y) +
                              " · " +
                              period(y)
                            }
                            go={() => {
                              if (
                                commit("Запрос отправлен", (d) => {
                                  d.requests.unshift({
                                    a: x.id,
                                    b: y.id,
                                    from: user,
                                    to: y.u!,
                                    status: pending,
                                  });
                                })
                              ) {
                                go(2);
                                direction(true);
                              }
                            }}
                          />
                        ))
                      ) : (
                        <P>Нет доступных дежурств для обмена</P>
                      ))}
                  </>
                )}
                {!user && (
                  <B
                    t="Изменить назначение и даты"
                    go={() => {
                      jump(x.start);
                      editing(x.id);
                      set({
                        product: x.product,
                        version: x.version,
                        start: x.start,
                        end: x.end,
                      });
                      pick(x.u);
                    }}
                  />
                )}
              </>
            )}
          </>
        )}
      </View>
    );
  }
  const list = shifts.filter((x) =>
    overlap(x, {
      start: date || day(month, 1),
      end: date || day(month + 1, 0),
    }),
  );
  const archive = search(db, query).filter(
    (x) =>
      (!product || product === x.product) &&
      (who < 0 || who === x.u) &&
      (!range || (draft.start <= x.start && x.start <= draft.end)),
  );
  const calendar = (
    <TeamCalendar
      m={month}
      shifts={
        tab === 0 && personal ? shifts.filter((x) => x.u === user) : shifts
      }
      user={user}
      date={date}
      select={(d) => {
        if (tab === 0) {
          go(1);
          toggle(true);
        }
        filterDay(d === date ? "" : d);
        expand(-1);
      }}
      open={(x) => {
        go(1);
        toggle(false);
        filterDay(x.start < day(month, 1) ? day(month, 1) : x.start);
        expand(x.id);
      }}
    />
  );
  return (
    <>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingVertical: 6,
          gap: 8,
        }}
      >
        <Icon name="bolt" color={c.red} size={24} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[s.title, { flex: 1, fontSize: 22 }]}
        >
          Release Duty
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: menu }}
          onPress={() => {
            profileMenu(!menu);
          }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            padding: 5,
            paddingRight: 10,
            maxWidth: "50%",
            backgroundColor: c.control,
            borderRadius: radius.pill,
          }}
        >
          <Avatar id={user} />
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[s.btnText, { flexShrink: 1 }]}
          >
            {profiles[user]}
          </Text>
          <Icon
            name={menu ? "up" : "down"}
            size={17}
            color={c.muted}
            weight={3}
          />
        </Pressable>
      </View>
      <View style={{ flex: 1 }}>
        <ScrollView
          accessibilityElementsHidden={menu}
          importantForAccessibility={menu ? "no-hide-descendants" : "auto"}
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={s.body}
        >
          {tab > 0 && (
            <Row>
              {[3, 5, 6, 8].includes(tab) && <B t="‹ Ещё" go={() => go(7)} />}
              <Text style={s.title}>{titles[tab]}</Text>
            </Row>
          )}
          {tab === 8 && <About db={db} commit={commit} notify={notify} />}
          {tab === 7 && (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  profileMenu(!menu);
                }}
                style={[
                  s.card,
                  {
                    backgroundColor: tones[user],
                    backgroundImage:
                      "linear-gradient(115deg, " +
                      tones[user] +
                      ", " +
                      c.white +
                      ")",
                  },
                ]}
              >
                <Row>
                  <View
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 34,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: accents[user],
                      backgroundImage:
                        "linear-gradient(140deg, " +
                        (user ? tones[user] : c.red) +
                        ", " +
                        accents[user] +
                        ")",
                    }}
                  >
                    <Icon name="peaks" size={54} color={c.white} weight={1.6} />
                  </View>
                  <View>
                    <H>{profiles[user]}</H>
                    <P>{user ? "Участник" : "Администратор"}</P>
                  </View>
                </Row>
              </Pressable>
              <Card>
                {[3, 5, 6, 8].map((id, i) => (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    onPress={() => go(id)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      paddingVertical: 9,
                      borderBottomWidth: i === 3 ? 0 : 1,
                      borderColor: c.line,
                    }}
                  >
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: tones[[0, 2, 1, 2][i]],
                      }}
                    >
                      <Icon
                        name={
                          i === 0
                            ? "palm"
                            : i === 1
                              ? "team"
                              : i === 2
                                ? "chart"
                                : "info"
                        }
                        color={[c.red, c.sea, c.violet, c.sea][i]}
                        weight={i === 2 ? 3.5 : 2}
                      />
                    </View>
                    <Text style={[s.h, { flex: 1 }]}>{titles[id]}</Text>
                    <Icon name="right" size={18} color={c.muted} />
                  </Pressable>
                ))}
              </Card>
            </>
          )}
          {tab !== 8 && !!clashes.length && (
            <Card>
              <H>Отпуск совпадает с дежурством</H>
              <P>{clashes.map(label).join(", ")}. Предложи обмен.</P>
            </Card>
          )}
          {tab === 0 && (
            <>
              <View
                style={{
                  borderRadius: radius.card,
                  overflow: "hidden",
                  backgroundColor: c.peach,
                  minHeight: 172,
                  justifyContent: "center",
                }}
              >
                <Image
                  source={require("./assets/train.png")}
                  resizeMode="cover"
                  style={{
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                    left: 0,
                    top: 0,
                  }}
                />
                <View
                  style={{
                    width: "52%",
                    paddingVertical: 14,
                    paddingLeft: 14,
                    gap: 8,
                    alignItems: "flex-start",
                  }}
                >
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={{ color: c.ink, fontSize: 14, maxWidth: "100%" }}
                  >
                    Ближайшее дежурство
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      s.title,
                      { fontSize: 30, lineHeight: 36, maxWidth: "100%" },
                    ]}
                  >
                    {mine.length ? label(mine[0]) : "Нет дежурств"}
                  </Text>
                  {!!mine.length && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        maxWidth: "100%",
                      }}
                    >
                      <Icon name="date" size={18} color={c.red} />
                      <Text
                        adjustsFontSizeToFit
                        numberOfLines={1}
                        style={{
                          fontWeight: "600",
                          color: c.red,
                          fontSize: 16,
                          flexShrink: 1,
                        }}
                      >
                        {shortPeriod(mine[0])}
                      </Text>
                    </View>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    style={{
                      paddingHorizontal: 15,
                      paddingVertical: 9,
                      marginTop: 4,
                      flexDirection: "row",
                      gap: 7,
                      alignItems: "center",
                      maxWidth: "100%",
                      borderRadius: radius.pill,
                      ...shadow,
                      backgroundColor: c.white,
                    }}
                    onPress={() => {
                      if (!mine.length) return go(1);
                      jump(mine[0].start);
                      filterDay(mine[0].start);
                      expand(mine[0].id);
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        fontWeight: "600",
                        color: c.ink,
                        fontSize: 15,
                        flexShrink: 1,
                      }}
                    >
                      {mine.length ? "Подробнее" : "Календарь"}
                    </Text>
                    <Icon name="arrow" size={18} weight={2.6} />
                  </Pressable>
                </View>
              </View>
              {!!active.length && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => go(2)}
                  style={[
                    s.card,
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      paddingVertical: 10,
                    },
                  ]}
                >
                  <View
                    style={{
                      backgroundColor: c.soft,
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="swap" color={c.red} size={22} weight={2.4} />
                  </View>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[s.h, { flex: 1, fontSize: 17 }]}
                  >
                    Запрос на обмен
                  </Text>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: c.red,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      adjustsFontSizeToFit
                      numberOfLines={1}
                      style={{
                        color: c.white,
                        fontSize: 15,
                        fontWeight: "700",
                      }}
                    >
                      {active.length}
                    </Text>
                  </View>
                  <Icon name="right" color={c.muted} size={18} weight={3} />
                </Pressable>
              )}
              <Card>
                <Month m={month} set={change} />
                <Segment
                  items={["Все релизы", "Мои дежурства"]}
                  index={Number(personal)}
                  select={(i) => onlyMine(!!i)}
                />
                {calendar}
              </Card>
              <H>Мои дежурства</H>
              {mine.map(item)}
            </>
          )}
          {tab === 1 && (
            <>
              <Segment
                items={["Месяц", "Список"]}
                index={grid ? 0 : 1}
                select={(i) => {
                  toggle(!i);
                  filterDay("");
                  expand(-1);
                }}
              />
              {!user && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: admin }}
                  onPress={() => manage(!admin)}
                  style={[
                    s.card,
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      paddingVertical: 11,
                    },
                  ]}
                >
                  <Icon name="sliders" color={c.red} size={20} />
                  <Text style={[s.btnText, { flex: 1, textAlign: "left" }]}>
                    Управление графиком
                  </Text>
                  <Icon
                    name={admin ? "up" : "down"}
                    size={18}
                    color={c.muted}
                  />
                </Pressable>
              )}
              {!user && admin && (
                <Card>
                  <H>График релизов</H>
                  <Row>
                    <B
                      t="＋ Релиз"
                      go={() => {
                        editing(-1);
                        set({
                          ...empty,
                          start: day(month, 1),
                          end: day(month, 1),
                        });
                        preview([]);
                      }}
                    />
                    <B t="Загрузить график" go={upload} />
                    <B t="Пример на апрель" go={() => preview(csv(sample))} />
                  </Row>
                  {rows.length > 0 && (
                    <>
                      <P>Новых строк · {rows.length}</P>
                      {rows.slice(0, 5).map((r, i) => (
                        <P key={i}>
                          {label(r)} · {period(r)}
                        </P>
                      ))}
                      <B
                        t="Добавить в календарь"
                        go={() => {
                          if (commit("График добавлен", (d) => add(d, rows)))
                            jump(rows[0].start);
                        }}
                      />
                      <B t="Отмена" go={() => preview([])} />
                    </>
                  )}
                  <P>
                    Без назначения · {shifts.filter((x) => x.u === null).length}
                  </P>
                  <B
                    hot
                    t="Распределить"
                    go={() => commit("Распределение завершено", distribute)}
                  />
                </Card>
              )}
              {edit !== null && !user && (
                <Card>
                  <H>{edit === -1 ? "Новый релиз" : label(draft)}</H>
                  {edit === -1 ? (
                    <>
                      <Row>
                        {products.map((p) => (
                          <B
                            t={p}
                            key={p}
                            on={draft.product === p}
                            go={() => set({ ...draft, product: p })}
                          />
                        ))}
                      </Row>
                      <Keypad
                        value={draft.version}
                        set={(v) => set({ ...draft, version: v })}
                      />
                    </>
                  ) : (
                    <Row>
                      {[null, ...queue].map((u) => (
                        <B
                          key={String(u)}
                          t={u === null ? "Без назначения" : profiles[u]}
                          on={person === u}
                          go={() => pick(u)}
                        />
                      ))}
                    </Row>
                  )}
                  {dates}
                  <Row>
                    <B hot t="Сохранить" go={saveRelease} />
                    <B t="Отмена" go={() => editing(null)} />
                  </Row>
                </Card>
              )}
              <Card>
                <Month
                  m={month}
                  set={(m) => {
                    change(m);
                    filterDay("");
                  }}
                />
                {!!date && <B t="Все даты" go={() => filterDay("")} />}
                {grid && calendar}
              </Card>
              <Card>
                <Row>
                  <H>
                    {date
                      ? "События · " + date.split("-").reverse().join(".")
                      : "События в " + inMonth[((month % 12) + 12) % 12]}
                  </H>
                  <P>{list.length}</P>
                </Row>
                {!list.length && <P>Релизов нет</P>}
                {list.map(item)}
              </Card>
            </>
          )}
          {tab === 2 && (
            <>
              <Segment
                items={["Входящие", "Исходящие"]}
                index={Number(outgoing)}
                select={(i) => direction(!!i)}
              />
              {!db.requests.some(
                (r) => (outgoing ? r.from : r.to) === user,
              ) && <P>Запросов пока нет</P>}
              {db.requests.map((r, i) =>
                (outgoing ? r.from : r.to) !== user ? null : (
                  <Card key={i}>
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 10,
                        alignItems: "center",
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: c.soft,
                          borderRadius: 22,
                          padding: 10,
                        }}
                      >
                        <Icon name="swap" color={c.red} />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <H>Запрос на обмен</H>
                        <P>
                          {profiles[r.from]} → {profiles[r.to]}
                        </P>
                      </View>
                    </View>
                    <Text
                      style={[
                        badge,
                        r.status === "Обмен принят"
                          ? { color: c.forest, backgroundColor: c.green }
                          : r.status === pending
                            ? { color: c.sea, backgroundColor: c.blue }
                            : { color: c.strong, backgroundColor: c.soft },
                      ]}
                    >
                      {r.status}
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      {[db.shifts[r.a], db.shifts[r.b]].map((x, i) => (
                        <Fragment key={x.id}>
                          {i === 1 && (
                            <Icon name="swap" size={18} color={c.muted} />
                          )}
                          <View
                            style={{
                              flex: 1,
                              backgroundColor: tones[tone(x, user)],
                              padding: 10,
                              borderRadius: radius.tile,
                              gap: 5,
                            }}
                          >
                            <Text
                              adjustsFontSizeToFit
                              numberOfLines={1}
                              style={s.h}
                            >
                              {label(x)}
                            </Text>
                            <P>{owner(x)}</P>
                            <Text adjustsFontSizeToFit numberOfLines={1}>
                              {shortPeriod(x)}
                            </Text>
                          </View>
                        </Fragment>
                      ))}
                    </View>
                    {r.status === pending && (
                      <Row>
                        {r.to === user && (
                          <B
                            hot
                            t="Принять обмен"
                            go={() =>
                              commit("Обмен принят", (d) =>
                                accept(d, d.requests[i], user),
                              )
                            }
                          />
                        )}
                        <B
                          t={r.to === user ? "Отклонить" : "Отозвать"}
                          go={() =>
                            commit("Запрос закрыт", (d) => {
                              d.requests[i].status =
                                r.to === user ? "Отклонён" : "Отозван";
                            })
                          }
                        />
                      </Row>
                    )}
                  </Card>
                ),
              )}
              <H>Мои дежурства</H>
              {mine.map(item)}
            </>
          )}
          {tab === 3 && (
            <>
              <Card>
                <H>Мой отпуск</H>
                <P>
                  Обе даты входят в отпуск. Для одного дня выбери одинаковые
                  даты.
                </P>
                {dates}
                <B
                  hot
                  t="Добавить отпуск"
                  go={() =>
                    commit("Отпуск добавлен", (d) =>
                      addVacation(d, user, {
                        start: draft.start,
                        end: draft.end,
                      }),
                    )
                  }
                />
              </Card>
              <H>Отпуска команды</H>
              {!db.vac.length && <P>Отпусков пока нет</P>}
              {db.vac.map((v, i) => (
                <Card key={i}>
                  <H>{profiles[v.u]}</H>
                  <P>{period(v)}</P>
                  {v.u === user && (
                    <B
                      t="Удалить"
                      go={() =>
                        commit("Отпуск удалён", (d) => {
                          d.vac.splice(i, 1);
                        })
                      }
                    />
                  )}
                </Card>
              ))}
            </>
          )}
          {tab === 4 && (
            <>
              <View
                style={[
                  s.card,
                  {
                    borderRadius: radius.pill,
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 0,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: keys }}
                  onPress={() => {
                    keypad(!keys);
                    tune(-1);
                  }}
                  style={{
                    minHeight: 46,
                    flexDirection: "row",
                    gap: 10,
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  <Icon name="search" color={c.muted} size={19} />
                  <Text
                    style={{
                      fontSize: 16,
                      color: query ? c.ink : c.muted,
                      flex: 1,
                    }}
                  >
                    {query || "Поиск по версии"}
                  </Text>
                </Pressable>
                {!!query && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Очистить поиск"
                    onPress={() => type("")}
                    hitSlop={10}
                  >
                    <Text style={s.h}>×</Text>
                  </Pressable>
                )}
              </View>
              {keys && (
                <Card>
                  <Keypad value={query} set={type} />
                  <B t="Готово" go={() => keypad(false)} />
                </Card>
              )}
              <View style={{ flexDirection: "row", gap: 6 }}>
                {[
                  profiles[who] || "Команда",
                  product || "Продукт",
                  "Период",
                ].map((name, i) => {
                  const active =
                    [who >= 0, !!product, range][i] || filters === i;
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      accessibilityState={{
                        expanded: filters === i,
                        selected: active,
                      }}
                      onPress={() => {
                        keypad(false);
                        tune(filters === i ? -1 : i);
                      }}
                      style={{
                        ...shadow,
                        backgroundColor: active ? c.soft : c.white,
                        borderRadius: radius.pill,
                        minHeight: 40,
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                        paddingHorizontal: 8,
                      }}
                    >
                      <Text
                        adjustsFontSizeToFit
                        numberOfLines={1}
                        style={{
                          flexShrink: 1,
                          fontSize: 13,
                          fontWeight: "600",
                          color: active ? c.strong : c.ink,
                        }}
                      >
                        {name}
                      </Text>
                      <Icon name={filters === i ? "up" : "down"} size={13} />
                    </Pressable>
                  );
                })}
              </View>
              {filters >= 0 && (
                <Card>
                  {filters === 0 && (
                    <ProfileButtons
                      user={who}
                      choose={(u) => {
                        by(who === u ? -1 : u);
                        tune(-1);
                      }}
                    />
                  )}
                  {filters === 1 && (
                    <Row>
                      {products.map((p) => (
                        <B
                          key={p}
                          t={p}
                          on={product === p}
                          go={() => {
                            filter(p === product ? "" : p);
                            tune(-1);
                          }}
                        />
                      ))}
                    </Row>
                  )}
                  {filters === 2 && (
                    <>
                      <P>Период начала релиза</P>
                      {dates}
                      <B
                        t="Применить"
                        hot
                        go={() => {
                          between(true);
                          tune(-1);
                        }}
                      />
                    </>
                  )}
                  <B
                    t="Сбросить фильтры"
                    go={() => {
                      by(-1);
                      filter("");
                      between(false);
                      tune(-1);
                    }}
                  />
                </Card>
              )}
              {!archive.length && (
                <Card>
                  <H>Ничего не найдено</H>
                </Card>
              )}
              {archive.map((x, i) => (
                <Fragment key={x.id}>
                  {x.start.slice(0, 7) !==
                    archive[i - 1]?.start.slice(0, 7) && (
                    <Text style={[s.title, { fontSize: 21, marginTop: 6 }]}>
                      {months[Number(x.start.slice(5, 7)) - 1]}{" "}
                      {x.start.slice(0, 4)}
                    </Text>
                  )}
                  {item(x)}
                </Fragment>
              ))}
            </>
          )}
          {tab === 5 && (
            <Card>
              <H>Очередь дежурств</H>
              {queue.map((u, i) => (
                <Row key={u}>
                  <P>{i + 1}</P>
                  <Avatar id={u} />
                  <View>
                    <H>{profiles[u]}</H>
                    <P>{u ? "Участник" : "Администратор"}</P>
                  </View>
                </Row>
              ))}
            </Card>
          )}
          {tab === 6 &&
            Array.from(new Set(shifts.map((x) => x.round).filter(Boolean))).map(
              (r) => {
                const group = shifts.filter((x) => x.round === r);
                return (
                  <Card key={r}>
                    <H>Круг {r}</H>
                    <View
                      style={{
                        alignSelf: "center",
                        width: 144,
                        height: 144,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <View
                        style={{
                          position: "absolute",
                          width: 144,
                          height: 144,
                          borderWidth: 11,
                          borderRadius: 72,
                          transform: [{ rotate: "45deg" }],
                          borderColor: c.soft,
                          ...Object.fromEntries(
                            ["Top", "Right", "Bottom", "Left"]
                              .slice(0, group.filter((x) => x.done).length)
                              .map((side) => [
                                "border" + side + "Color",
                                c.red,
                              ]),
                          ),
                        }}
                      />
                      <Text style={s.title}>
                        {group.filter((x) => x.done).length} из{" "}
                        {profiles.length}
                      </Text>
                      <P>Завершено</P>
                    </View>
                    <H>Дни дежурств</H>
                    {profiles.map((p, u) => {
                      const x = group.find((y) => y.u === u);
                      const days = x
                        ? 1 +
                          (Date.parse(x.end) - Date.parse(x.start)) / 86400000
                        : 0;
                      const max = Math.max(
                        1,
                        ...group.map(
                          (y) =>
                            1 +
                            (Date.parse(y.end) - Date.parse(y.start)) /
                              86400000,
                        ),
                      );
                      return (
                        <Row key={p}>
                          <Avatar id={u} />
                          <View style={{ flex: 1, gap: 6 }}>
                            <H>{p}</H>
                            <View
                              style={{
                                backgroundColor: c.line,
                                borderRadius: 5,
                              }}
                            >
                              <View
                                style={{
                                  height: 6,
                                  width: `${(100 * days) / max}%`,
                                  backgroundColor: c.red,
                                  borderRadius: 5,
                                }}
                              />
                            </View>
                          </View>
                          <P>{days} дн.</P>
                        </Row>
                      );
                    })}
                  </Card>
                );
              },
            )}
        </ScrollView>
        <Navigation tab={tab} go={go} />
        {menu && (
          <View
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              zIndex: 10,
            }}
            accessibilityViewIsModal
            onAccessibilityEscape={() => profileMenu(false)}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Закрыть список команд"
              onPress={() => profileMenu(false)}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: c.scrim,
              }}
            />
            <View
              style={[
                s.card,
                {
                  alignSelf: "flex-end",
                  width: 240,
                  maxWidth: "94%",
                  marginRight: 12,
                  gap: 2,
                  padding: 10,
                },
              ]}
            >
              {profiles.map((name, i) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: user === i }}
                  key={name}
                  onPress={() => {
                    choose(i);
                    go(0);
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 8,
                    gap: 10,
                    backgroundColor: i === user ? c.soft : c.white,
                    borderRadius: radius.tile,
                  }}
                >
                  <Avatar id={i} />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 16,
                      fontWeight: "600",
                      color: c.ink,
                    }}
                  >
                    {name}
                  </Text>
                  {user === i && (
                    <Text style={{ color: c.red, fontSize: 18 }}>✓</Text>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    </>
  );
}
function ProfileButtons({
  user,
  choose,
}: {
  user: number;
  choose: (u: number) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: 8,
      }}
    >
      {profiles.map((p, i) => (
        <View key={i} style={{ width: "49%" }}>
          <B t={p} on={user === i} go={() => choose(i)} />
        </View>
      ))}
    </View>
  );
}
