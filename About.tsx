import { Image, View, Text, Linking } from "react-native";
import { useState } from "react";
import type { Props } from "./App";
import { seed } from "./rules";
import { B, H, P, Card, Row, styles as s } from "./ui";
export default function About({ db, commit, notify }: Props) {
  const [confirm, ask] = useState(false);
  return (
    <>
      <View
        style={[
          s.card,
          {
            padding: 0,
            minHeight: 152,
            overflow: "hidden",
            justifyContent: "center",
          },
        ]}
      >
        <Image
          source={require("./assets/train.png")}
          resizeMode="cover"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: "100%",
          }}
        />
        <View style={{ width: "54%", padding: 14, paddingRight: 0, gap: 8 }}>
          <H>Release Duty</H>
          <P>Планировщик дежурств по релизам</P>
          <Text selectable style={s.tag}>
            Сборка {process.env.EXPO_PUBLIC_COMMIT?.slice(0, 8) || "dev"}
          </Text>
        </View>
      </View>
      <Card>
        <B
          hot
          t="Открыть веб-версию ↗"
          go={() =>
            Linking.openURL("https://tribe-i.ru/pryadkina/release-duty/").catch(
              () => notify("Не удалось открыть ссылку"),
            )
          }
        />
      </Card>
      <Card>
        <H>Все релизы. Одна очередь.</H>
        <P>
          Эверест — администратор. В календаре добавь релиз или загрузи график и
          нажми «Распределить». За один круг каждый профиль получает одно
          дежурство.
        </P>
        <P>
          Отпуск совпал с дежурством? Предложи обмен. Запросы видны внутри
          приложения, Telegram отключён.
        </P>
        <P>
          Локальная демоверсия. Используй только вымышленные данные. При сбросе
          все изменения на этом устройстве будут потеряны.
        </P>
        {confirm ? (
          <Row>
            <B
              hot
              t="Сбросить"
              go={() => {
                commit("Демоданные восстановлены", (d) =>
                  Object.assign(d, seed()),
                );
                ask(false);
              }}
            />
            <B t="Отмена" go={() => ask(false)} />
          </Row>
        ) : (
          <B t="Восстановить демоданные" go={() => ask(true)} />
        )}
      </Card>
      <Card>
        <H>История изменений</H>
        {db.log.length ? (
          db.log.map((x, i) => <P key={i}>{x}</P>)
        ) : (
          <P>Здесь появятся последние действия</P>
        )}
      </Card>
    </>
  );
}
