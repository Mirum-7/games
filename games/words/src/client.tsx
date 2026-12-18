"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useGame, type ClientGame } from "@games/sdk/react";
import { Avatar, Button, Card, Field, Timer } from "@games/sdk/ui";
import { manifest, type Actions, type View } from "./manifest";

export const WordsRoom = createContext<{
  names: Record<string, { name: string; avatar: string }>;
  serverTime: number;
}>({ names: {}, serverTime: 0 });

type EntryProps = {
  recipient?: string;
  changed?: boolean;
  previousWord?: string;
  disabled?: boolean;
  onConfirm(word: string): void;
};

/** Mount with the assignment version as key so a replacement starts with an empty draft. */
export function WordEntry({ recipient, changed, previousWord, disabled, onConfirm }: EntryProps) {
  return <Card>
    <form className="grid gap-5" onSubmit={event => {
      event.preventDefault();
      const word = String(new FormData(event.currentTarget).get("word") ?? "").trim();
      if (word && !disabled) onConfirm(word);
    }}>
      <h2 className="text-2xl font-extrabold">Загадайте слово</h2>
      {changed && <p role="status">Игрок вышел. Теперь вы загадываете слово для другого участника.</p>}
      {previousWord && <Button variant="secondary" disabled={disabled}
        onClick={() => onConfirm(previousWord)}>Оставить «{previousWord}»</Button>}
      <Field label={recipient ? "Слово для игрока " + recipient : "Секретное слово"} name="word"
        required pattern=".*\S.*" maxLength={80} autoComplete="off" placeholder="Например, мороженое" />
      <Button type="submit" disabled={disabled}>Загадать</Button>
    </form>
  </Card>;
}

function Elapsed({ start }: { start: number }) {
  const { serverTime } = useContext(WordsRoom);
  const [now, setNow] = useState(serverTime);
  useEffect(() => {
    const received = performance.now();
    const interval = setInterval(() => setNow(serverTime + performance.now() - received), 1000);
    return () => clearInterval(interval);
  }, [serverTime]);
  return <Timer seconds={(Math.max(now, serverTime) - start) / 1000} />;
}

function Guess({ disabled, confirm }: { disabled: boolean; confirm(): void }) {
  const [checking, setChecking] = useState(false);
  return checking ? <div className="grid gap-3">
    <strong>Угадали слово?</strong>
    <p>Запишем ваше время и место, затем покажем ответ. Отменить это действие нельзя.</p>
    <Button variant="confirm" disabled={disabled} onClick={confirm}>Да, угадал</Button>
    <Button variant="secondary" onClick={() => setChecking(false)}>Ещё угадываю</Button>
  </div> : <Button disabled={disabled} onClick={() => setChecking(true)}>Я угадал</Button>;
}

function Screen() {
  const { view, actions, send } = useGame<View, Actions>();
  const { phase, self, players, assignment, startedAt } = view;
  const { names } = useContext(WordsRoom);
  const mine = players.find(p => p.memberId === self);
  const setup = phase === "setup";
  const finished = phase === "finished";
  const count = players.filter(p => setup ? p.ready : p.place).length;
  const list = <ul className={mine ? "grid gap-2" : "grid gap-3 md:grid-cols-2 md:text-2xl xl:grid-cols-3"}>
    {players.map(p => {
      if (!setup && p === mine && !p.place) return null;
      const player = names[p.memberId];
      return <li key={p.memberId}
        className="flex items-center gap-2 rounded-2xl border-2 bg-[var(--paper)] p-2">
        {player && <Avatar avatar={player.avatar} />}
        <div className="min-w-0 grow">
          <div>{player?.name ?? "Игрок"}{p === mine && " · вы"}{p.left && " · вышел"}</div>
          {p.word && <strong className="text-xl">{p.word}</strong>}
        </div>
        {!finished && <span className="shrink-0 rounded-lg bg-[var(--mint)] px-2 font-bold">
          {setup ? p.ready && "Готов" : p.place && p.place + " место"}
        </span>}
      </li>;
    })}
  </ul>;
  if (finished) return list;

  return <section className={mine ? "grid items-start gap-5 md:grid-cols-2" : "grid gap-5"}>
    <Card className={mine?.place ? "grid gap-4 bg-[var(--mint)]" : "grid gap-4 bg-[#c5b3ff]"}>
      {setup ? <h2 className="text-2xl font-extrabold">
        {mine && !assignment ? "Слово принято! Ждём остальных" : "Собираем слова"}
      </h2> : mine && <>
        <h2 className="text-3xl font-extrabold">{mine.word ?? "Кто я?"}</h2>
        {mine.place ? <p>Вы заняли {mine.place} место за <Timer seconds={mine.durationMs! / 1000} />.
          Теперь можно помогать друзьям.</p> :
          <p>Задавайте вопросы вслух. Друзья отвечают только «да» или «нет».</p>}
      </>}
      <div className="flex flex-wrap justify-between gap-2 text-xl font-extrabold md:text-3xl">
        <span>{setup ? "Готовы" : "Угадали"} {count} из {players.length}</span>
        {startedAt !== null && <Elapsed start={startedAt} />}
      </div>
      {mine && !setup && !mine.place && <Guess disabled={!actions.includes("words.guess")}
        confirm={() => send("words.guess", {})} />}
    </Card>
    {assignment ? <WordEntry key={assignment.version} changed={assignment.changed}
      recipient={assignment.recipient ? names[assignment.recipient]?.name : undefined}
      previousWord={assignment.previousWord} disabled={!actions.includes("words.submit")}
      onConfirm={word => send("words.submit", { version: assignment.version, word })} /> :
      <div className="grid gap-3">
        {mine && !setup && <h2 className="text-xl font-extrabold">{mine.place ? "Все слова" : "Слова других игроков"}</h2>}
        {list}
      </div>}
  </section>;
}

export function assignmentVersion(view: unknown) {
  return (view as View | undefined)?.assignment?.version;
}

export const client = { manifest, Screen } satisfies ClientGame;
