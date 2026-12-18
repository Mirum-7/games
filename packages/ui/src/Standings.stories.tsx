import { useState } from "react";
import { Button, Card, Field, Standings, Timer } from "./index";

export default { title: "Igroteka/Standings", component: Standings };

const players = [
  { id: "1", name: "Маша", avatar: "blue", rank: 1, score: 12 },
  { id: "2", name: "Александра-Екатерина", avatar: "pink", rank: 2, score: 32 / 3 },
  { id: "3", name: "Миша", avatar: "orange", rank: 3, score: 7 },
];

export const Display = { args: { players } };

function Example() {
  const [changed, setChanged] = useState(false);
  return <Card className="mx-auto grid max-w-md gap-5">
    <strong>Итоги вечера · <Timer seconds={304} /></strong>
    <Standings players={changed ? [
      { ...players[1], rank: 1, score: 15 },
      { ...players[0], rank: 2 },
      players[2],
    ] : players} />
    <Button onClick={() => setChanged(!changed)}>{changed ? "Сначала" : "Следующий раунд"}</Button>
  </Card>;
}

export const RankChange = { render: Example };
export const Entry = { render: () => <Card className="grid max-w-md gap-4">
  <Field label="Что загадаем?" placeholder="Например, мороженое" />
  <Field label="Что загадаем?" defaultValue="Достопримечательность" error="Слово слишком длинное" />
</Card> };
