import { Fixture, client } from "./client";
import { useState } from "react";
import { GameProvider } from "@games/sdk/react";

export default { title: "Fixture/Game", component: Fixture };
export const Mixed = {};
export const Custom = { args: { custom: true } };

function Match() {
  const [round, setRound] = useState(1);
  return <GameProvider value={{
    view: { round }, actions: ["fixture.advance"],
    send(name) { if (name === "fixture.advance") setRound(round + 1); },
  }}>
    <client.Screen />
  </GameProvider>;
}

export const Connected = { render: Match };
