"use client";

import Link from "next/link";
import { useEffect, useMemo, type ReactNode } from "react";
import { GameProvider, type ClientGame } from "@games/sdk/react";
import { Button } from "@games/ui";
import { useStore } from "zustand";
import type { RoomSnapshot } from "@games/api";
import { createRoomClient } from "./client";

type Props = {
  code: string;
  mode: RoomSnapshot["mode"];
  games?: readonly (ClientGame & { actionVersion?: (view: unknown) => string | undefined })[];
  children?: (snapshot: RoomSnapshot, send: (action: string, payload: Record<string, string>) => void, animate: boolean, screen: ReactNode) => ReactNode;
};

export function RoomView({ code, mode, children, games = [] }: Props) {
  const client = useMemo(() => createRoomClient(code), [code]);
  useEffect(() => client.start(), [client]);
  const { snapshot, status, error, pending, retry, animateStandings } = useStore(client.store);

  useEffect(() => {
    if (status === "left") location.replace("/");
  }, [status]);

  if (status === "left") return null;
  if (status === "denied") return <p role="alert">Доступ к комнате закрыт. <Link className="home-link" href="/">На главную</Link></p>;
  if (!snapshot) return <p role="status">Подключаемся к комнате…</p>;
  if (snapshot.mode !== mode) return <ModeConflict />;
  const offline = status !== "live";
  const { match, viewerId } = snapshot;
  const game = games.find(g => g.manifest.id === match?.gameId);
  const actionVersion = game?.actionVersion;
  const Screen = snapshot.mode === "DISPLAY" ? game?.Display ?? game?.Screen : game?.Screen;
  const screen = match && Screen && (match.status === "LIVE" || snapshot.phase === "RESULTS") ? (
    <GameProvider value={{
      view: match.view,
      actions: offline || pending ? [] : match.actions,
      send(name, input) {
        const version = actionVersion?.(match.view);
        if (match.actions.includes(name)) void client.send(viewerId, "match.act", {
          matchId: match.id, roundId: match.roundId, name, input: JSON.stringify(input),
        }, version === undefined ? undefined : next => actionVersion?.(next.match?.view) === version);
      },
    }}>
      <Screen />
    </GameProvider>
  ) : null;
  return (
    <>
      <div className="room-notice">
        <p role="status">{offline ? "Нет связи. Данные могут устареть" : ""}</p>
        {error && <p role="alert">{error}</p>}
        {retry && <Button disabled={offline} onClick={retry}>Повторить</Button>}
      </div>
      <fieldset className="min-w-0" disabled={offline || !!pending} key={snapshot.viewerId}>
        {children ? children(snapshot, (action, payload) => client.send(snapshot.viewerId, action, payload), !!animateStandings, screen) : screen ??
          <ul>{snapshot.players.map(player => <li key={player.id}>{player.name}</li>)}</ul>}
      </fieldset>
    </>
  );
}

export function ModeConflict() {
  return <p role="alert">Этот браузер уже подключён к комнате в другом режиме.
    Откройте комнату на другом устройстве или в отдельном профиле браузера. <Link className="home-link" href="/">На главную</Link></p>;
}
