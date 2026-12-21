import { useState } from "react";
import { Text, View, Linking } from "react-native";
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
  Grid,
  Keypad,
  DatesField,
  monthOf,
  styles as s,
} from "./ui";

const tabs = [
  "Обзор",
  "Календарь",
  "Обмены",
  "Отпуска",
  "История",
  "Команда",
  "Статистика",
];
const empty = {
  product: products[0],
  version: "",
  start: day(0, 1),
  end: day(0, 1),
};
export default function Home({ db, commit, notify }: Props) {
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
      <Card key={x.id}>
        <Text style={s.tag}>
          {x.done ? "ЗАВЕРШЁН" : x.round ? "КРУГ " + x.round : "НОВЫЙ РЕЛИЗ"}
        </Text>
        <H>
          {label(x)} · {owner(x)}
        </H>
        <P>{period(x)}</P>
        <B
          t={open ? "Свернуть" : "Подробнее →"}
          go={() => {
            expand(open ? -1 : x.id);
            propose(-1);
          }}
        />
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
                              )
                                go(2);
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
      </Card>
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
  return (
    <>
      <Row>
        <Text style={s.tag}>ДЕМОПРОФИЛЬ</Text>
        <P>{user ? "Участник" : "Администратор"}</P>
      </Row>
      <ProfileButtons
        user={user}
        choose={(u) => {
          choose(u);
          go(0);
        }}
      />
      <Row>
        {tabs.map((x, i) => (
          <B
            t={x + (i === 2 && active.length ? " · " + active.length : "")}
            key={i}
            on={tab === i}
            go={() => go(i)}
          />
        ))}
      </Row>
      {!!clashes.length && (
        <Card>
          <H>Отпуск совпадает с дежурством</H>
          <P>{clashes.map(label).join(", ")}. Предложи обмен.</P>
        </Card>
      )}
      {tab === 0 && (
        <>
          <View style={s.hero}>
            <Text style={{ color: "#BFC8DD", fontWeight: "700" }}>
              БЛИЖАЙШЕЕ ДЕЖУРСТВО
            </Text>
            <Text style={[s.title, { color: "white", fontSize: 29 }]}>
              {mine.length ? label(mine[0]) : "Нет дежурств"}
            </Text>
            {!!mine.length && (
              <Text style={{ color: "white", fontSize: 17 }}>
                {period(mine[0])}
              </Text>
            )}
            <B
              hot
              t={
                active.length
                  ? "Запросы на обмен · " + active.length
                  : "Открыть календарь"
              }
              go={() => go(active.length ? 2 : 1)}
            />
          </View>
          <H>Мои дежурства</H>
          {mine.map(item)}
        </>
      )}
      {tab === 1 && (
        <>
          {!user && (
            <Card>
              <H>График релизов</H>
              <Row>
                <B
                  t="＋ Релиз"
                  go={() => {
                    editing(-1);
                    set({ ...empty, start: day(month, 1), end: day(month, 1) });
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
                  {[null, 0, 1, 2, 3, 4].map((u) => (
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
            <Row>
              <B
                t={grid ? "Список" : "Месяц"}
                go={() => {
                  toggle(!grid);
                  filterDay("");
                }}
              />
              {!!date && <B t="Все даты" go={() => filterDay("")} />}
            </Row>
            {grid && (
              <Grid
                m={month}
                marked={(d) => shifts.some((x) => x.start <= d && d <= x.end)}
                select={(d) => filterDay(d === date ? "" : d)}
              />
            )}
            <P>
              {date ? "Дата · " + date : "Релизы за месяц"} · {list.length}
            </P>
          </Card>
          {list.map(item)}
        </>
      )}
      {tab === 2 && (
        <>
          <H>Запросы на обмен</H>
          {!db.requests.some((r) => [r.from, r.to].includes(user)) && (
            <P>Запросов пока нет</P>
          )}
          {db.requests.map((r, i) =>
            ![r.from, r.to].includes(user) ? null : (
              <Card key={i}>
                <H>
                  {profiles[r.from]} → {profiles[r.to]}
                </H>
                <Text style={s.tag}>{r.status}</Text>
                {[db.shifts[r.a], db.shifts[r.b]].map((x) => (
                  <P key={x.id}>
                    {label(x)} · {owner(x)} · {period(x)}
                  </P>
                ))}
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
              Обе даты входят в отпуск. Для одного дня выбери одинаковые даты.
            </P>
            {dates}
            <B
              hot
              t="Добавить отпуск"
              go={() =>
                commit("Отпуск добавлен", (d) =>
                  addVacation(d, user, { start: draft.start, end: draft.end }),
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
          <Card>
            <H>История релизов</H>
            <P>Поиск по версии</P>
            <Keypad value={query} set={type} />
            <Row>
              {products.map((p) => (
                <B
                  key={p}
                  t={p}
                  on={product === p}
                  go={() => filter(p === product ? "" : p)}
                />
              ))}
            </Row>
            <P>Дежурный</P>
            <ProfileButtons user={who} choose={(u) => by(who === u ? -1 : u)} />
            <Row>
              <B t="Период начала" on={range} go={() => between(!range)} />
              <B
                t="Сбросить"
                go={() => {
                  type("");
                  by(-1);
                  filter("");
                  between(false);
                }}
              />
            </Row>
            {range && dates}
            <H>
              {archive.length
                ? "Найдено · " + archive.length
                : "Ничего не найдено"}
            </H>
          </Card>
          {archive.map(item)}
        </>
      )}
      {tab === 5 && (
        <Card>
          <H>Очередь по трайбам</H>
          {queue.map((u, i) => (
            <P key={u}>
              {i + 1}. {profiles[u]} · Трайб {["I", "V", "M", "V", "M"][u]} ·{" "}
              {u ? "Участник" : "Администратор"}
            </P>
          ))}
        </Card>
      )}
      {tab === 6 &&
        Array.from(new Set(shifts.map((x) => x.round).filter(Boolean))).map(
          (r) => {
            const group = shifts.filter((x) => x.round === r);
            return (
              <Card key={r}>
                <H>
                  Круг {r} · выполнено {group.filter((x) => x.done).length} из 5
                </H>
                {profiles.map((p, u) => {
                  const x = group.find((y) => y.u === u);
                  return (
                    <P key={p}>
                      {p} ·{" "}
                      {x
                        ? 1 +
                          (Date.parse(x.end) - Date.parse(x.start)) / 86400000
                        : 0}{" "}
                      дн.
                    </P>
                  );
                })}
              </Card>
            );
          },
        )}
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
    <Row>
      {profiles.map((p, i) => (
        <B t={p} key={i} on={user === i} go={() => choose(i)} />
      ))}
    </Row>
  );
}
