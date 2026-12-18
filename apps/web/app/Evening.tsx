import { useEffect, useState } from "react";
import type { RoomSnapshot } from "@games/api";
import { Avatar, Button, Card, Standings, Timer } from "@games/ui";
import { rank } from "./rank";

type Props = { animate: boolean; room: RoomSnapshot; present: (phase: RoomSnapshot["phase"]) => void };

function Board({ room, animate, totals }: Pick<Props, "room" | "animate"> & { totals: ReturnType<typeof rank> }) {
  const [progress, setProgress] = useState(() => animate &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1);
  useEffect(() => {
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame: number;
    const start = performance.now() + 200;
    function tick(now: number) {
      setProgress(Math.max(0, Math.min(1, (now - start) / 650)));
      if (now < start + 650) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate]);
  if (progress === 1) return <Standings players={totals} />;
  const awards = new Map(room.match?.results.map(r => [r.memberId, r.points ?? 0]));
  const old = rank(room.standings.map(p => ({ ...p, score: p.score - (awards.get(p.id) ?? 0) })));
  const rows = old.map(p => ({ ...p, score: p.score + progress * (awards.get(p.id) ?? 0) }));
  return <Standings players={rows} />;
}

export function Evening({ room, present, animate }: Props) {
  const { phase, match, standings, actions } = room;
  const totals = rank(standings);
  const winners = totals.filter(p => p.rank === 1);
  const results = [...(match?.results ?? [])].sort((a, b) => (a.place ?? Infinity) - (b.place ?? Infinity) ||
    (b.points ?? 0) - (a.points ?? 0));
  return <div className="grid items-start gap-5 md:grid-cols-2">
    <Card className="grid gap-4 bg-[#ffcf50] p-8">
      <h1 className="text-4xl font-extrabold tracking-tight">{phase === "RESULTS" ? "Итоги партии" :
        phase === "STANDINGS" ? "Рейтинг вечера" : "Итоги вечера"}</h1>
      {phase === "FINALE" && <>
        <p>{winners.length === 1 ? "Победитель вечера" : "Победители вечера"}</p>
        <div className="flex flex-wrap items-end justify-center gap-2">
          {totals.filter(p => p.rank <= 3).map(p => <div key={p.id}
            className="flex min-w-0 flex-col items-center gap-1 text-center font-extrabold"
            style={{ order: p.rank === 1 ? 2 : p.rank === 2 ? 1 : 3, flex: "1 0 28%" }}>
            <Avatar avatar={p.avatar} />
            {p.name}
            <div className="w-full rounded-t-xl border-2 pt-2 text-2xl"
              style={{ height: 110 - p.rank * 22, background: ["#fff2a1", "#f5efff", "#ffac82"][p.rank - 1] }}>
              {p.rank}
            </div>
          </div>)}
        </div>
      </>}
      {!actions.includes("room.present") ? <p>Ждём ведущего</p> :
        phase === "RESULTS" ? <Button variant="secondary" onClick={() => present("STANDINGS")}>К рейтингу вечера</Button> :
          <>
            <Button variant="confirm" onClick={() => present("LOBBY")}>{phase === "FINALE" ? "Сыграть ещё раз" : "В лобби"}</Button>
            {phase === "STANDINGS" && <button className="link" onClick={() => present("FINALE")}>Завершить вечер</button>}
          </>}
    </Card>
    <Card className="grid gap-3">
      {phase === "RESULTS" ? results.length ? results.map(row => {
        const player = standings.find(p => p.id === row.memberId);
        return player && <div key={player.id} className="match-result flex items-center gap-2 text-lg">
          <span className="min-w-4 whitespace-nowrap">{row.place}</span>
          <Avatar avatar={player.avatar} />
          <div className="result-player min-w-0 grow">
            <strong>{player.name}</strong>
            {row.durationMs !== null && <Timer seconds={row.durationMs / 1000} />}
          </div>
          <b className="min-w-12 text-right whitespace-nowrap">+{Math.round(row.points ?? 0)}</b>
        </div>;
      }) : <p>Нет начислений</p> : <Board totals={totals} animate={animate} room={room} />}
    </Card>
  </div>;
}
