import { useState } from "react";
import { Button, Card } from "@games/sdk/ui";
import { useGame, type ClientGame } from "@games/sdk/react";
import { manifest } from "./manifest";

export function Fixture({ custom = false }: { custom?: boolean }) {
  const [playing, setPlaying] = useState(true);
  if (!playing) return <Card><Button onClick={() => setPlaying(true)}>Начать игру</Button></Card>;
  const leave = () => setPlaying(false);
  if (custom) return <button style={{ padding: 18, background: "navy", color: "white" }} onClick={leave}>
    Выйти из игры
  </button>;
  return <article style={{ "--action": "#c6b4ff", padding: 16, background: "#fff" } as React.CSSProperties}>
    <h2>Достопримечательность</h2>
    <Button onClick={leave}>Выйти из игры</Button>
  </article>;
}

function Screen() {
  const { view, actions, send } = useGame<{ round: number }, { "fixture.advance": Record<string, never> }>();
  return <Card>
    <p>Раунд {view.round}</p>
    {actions.includes("fixture.advance") &&
      <Button onClick={() => send("fixture.advance", {})}>Следующий раунд</Button>}
  </Card>;
}

export const client = { manifest, Screen } satisfies ClientGame;
