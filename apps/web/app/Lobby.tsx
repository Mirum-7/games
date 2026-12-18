import Link from "next/link";
import { useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Avatar, Button, Card, Checkbox, Standings } from "@games/ui";
import type { Manifest } from "@games/sdk";
import type { RoomSnapshot } from "@games/api";
import { Entry } from "../entry";
import { DisplayPairing } from "../pairing";
import { Cover, Header, Modal, Shelf } from "./shared";
import { Evening } from "./Evening";
import { rank } from "./rank";

type Props = {
  code: string;
  room: RoomSnapshot;
  animate: boolean;
  children: ReactNode;
  send: (action: string, payload: Record<string, string>) => void;
};

function Invitation({ code }: { code: string }) {
  const [qr, showQr] = useState(false);
  const [message, setMessage] = useState("");
  const link = location.origin + "/?room=" + code;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Ссылка скопирована");
    } catch { setMessage(link); }
  }
  return <Card className="border-dashed bg-[#fff1bd] px-3 py-3 sm:px-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="muted">Код комнаты</p><strong className="text-2xl tracking-wider">{code}</strong></div>
      <div className="flex gap-2">
        <Button className="px-3" variant="secondary" onClick={copy} aria-label="Скопировать ссылку" title="Скопировать ссылку">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2" />
          </svg>
          <span className="hidden xl:inline">Скопировать ссылку</span></Button>
        <Button className="px-3" variant="secondary" onClick={() => showQr(true)} aria-label="QR-код" title="QR-код">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h3v3h3m-6 0v3m6-9v3" />
          </svg></Button>
      </div>
    </div>
    <p role="status" className="select-all">{message}</p>
    {qr && <Modal title="Пригласить друзей" close={() => showQr(false)}>
      <QRCodeSVG value={link} marginSize={4} size={320} className="mx-auto h-auto max-w-full" title="Войти в комнату" />
      <p className="text-center text-2xl tracking-widest">{code}</p>
    </Modal>}
  </Card>;
}

function ReadinessIcon({ ready }: { ready: boolean }) {
  return <svg aria-hidden className="shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
    {ready ? <path d="M3 8l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> :
      <><circle cx="3" cy="8" r="1.5" /><circle cx="8" cy="8" r="1.5" /><circle cx="13" cy="8" r="1.5" /></>}
  </svg>;
}

function Players({ room }: { room: RoomSnapshot }) {
  const { players, ready, hostId, memberId } = room;
  const longest = Math.max(0, ...players.map(p => p.name.length));
  const size = longest > 24 ? "wide" : longest > 11 ? "medium" : longest > 8 ? "regular" : "short";
  return <Card className="players min-w-0 p-4 md:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-extrabold">Игроки · {players.length}</h2>
      <span className="rounded-full bg-[#b4f1dd] px-2.5 py-1 text-xs font-extrabold">Готовы {ready.length} из {players.length}</span>
    </div>
    {!players.length ? <p className="mt-3">Пригласите игроков по коду или ссылке.</p> :
      <ul className={`roster ${size}`}>
        {players.map(p => {
          const done = ready.includes(p.id);
          const tag = [p.id === hostId && "Ведущий", p.id === memberId && "Вы"].filter(Boolean).join(" · ");
          return <li key={p.id} className="person" data-ready={done}>
            <div className="face">
              <Avatar avatar={p.avatar} />
              <b aria-hidden><ReadinessIcon ready={done} /></b>
            </div>
            <div className="name">{p.name}
              {tag && <span className="mt-0.5 block text-xs font-bold text-[#705d50]">{tag}</span>}
            </div>
            <span className="state">{done ? "Готов" : "Ждём"}</span>
          </li>;
        })}
      </ul>}
  </Card>;
}

type LobbyProps = Pick<Props, "room" | "send"> & { game?: Manifest };

function GameChoice({ room, send, game }: LobbyProps) {
  const { actions, catalog, lobbyId, hostEpoch } = room;
  const [detail, setDetail] = useState<Manifest | "catalog" | "settings">();
  const configure = actions.includes("room.configure");
  const current = room.settings;
  const settings = current && typeof current === "object" && !Array.isArray(current) ? current : {};
  const options = Object.entries(game?.settings ?? {}).filter(([, spec]) => typeof spec.default === "boolean");
  function choose(item: Manifest) {
    if (item.id !== game?.id) {
      const defaults = Object.fromEntries(Object.entries(item.settings).map(([key, spec]) => [key, spec.default]));
      send("room.configure", { lobbyId, hostEpoch, gameId: item.id, settings: JSON.stringify(defaults) });
    }
    setDetail(undefined);
  }
  return <Card className="lobby-game min-w-0 p-4 pb-3 md:p-5">
    {game ? <>
      <div className="selected-game flex items-center gap-2 sm:gap-4">
        <Cover game={game} />
        <div className="min-w-0 grow">
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{game.title}</h1>
          <p className="text-xs font-bold text-[#705d50]">{game.players.min}–{game.players.max} игроков</p>
        </div>
        <button className="link shrink-0 text-sm" onClick={() => setDetail("catalog")}>{configure ? "Сменить" : "Все игры"}</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 border-t border-dashed border-[#cdbfa9] text-sm">
        <button className="link flex items-center gap-1.5" onClick={() => setDetail(game)}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M10 5Q6 2 1 4v13q5-2 9 0 4-2 9 0V4q-5-2-9 1v12" />
          </svg>Правила
        </button>
        {!!options.length && <button className="link flex items-center gap-1.5" onClick={() => setDetail("settings")}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M1 4h18M1 10h18M1 16h18M6 1v6m8 0v6m-7 0v6" />
          </svg>Настройки
        </button>}
      </div>
      {options.map(([key, spec]) => <p className="text-[13px] text-[#625340]" key={key}>
        {spec.label} — {settings[key] ? "да" : "нет"}
      </p>)}
    </> : <>
      <h2 className="text-xl font-extrabold">Игра вечера</h2>
      {!!catalog.length && <p className="my-2">{configure ? "Выберите игру" : "Ведущий выбирает игру"}</p>}
      <Shelf catalog={catalog} select={configure ? choose : setDetail} />
    </>}
    {detail === "settings" && game ? <Modal title="Настройки игры" close={() => setDetail(undefined)}>
      <form className="grid gap-4" onSubmit={event => {
        event.preventDefault();
        if (!configure) return;
        const form = new FormData(event.currentTarget);
        const next = { ...settings };
        for (const [key] of options) next[key] = form.has(key);
        send("room.configure", { lobbyId, hostEpoch, gameId: game.id, settings: JSON.stringify(next) });
        setDetail(undefined);
      }}>
        {options.map(([key, spec]) => <Checkbox key={key} name={key} label={spec.label}
          defaultChecked={settings[key] === true} disabled={!configure} />)}
        {configure && <>
          <p className="muted">Готовность игроков сохранится.</p>
          <Button type="submit">Сохранить</Button>
        </>}
      </form>
    </Modal> : detail && detail !== "settings" && <Modal title={detail === "catalog" ? "Все игры" : detail.title} close={() => setDetail(undefined)}>
      {detail === "catalog" ? <Shelf catalog={catalog} select={configure ? choose : setDetail} /> :
        <p className="whitespace-pre-line">{detail.rules}</p>}
    </Modal>}
  </Card>;
}

function LobbyBar({ room, send, game }: LobbyProps) {
  const { actions, memberId, players, lobbyId, hostEpoch } = room;
  const ready = !!memberId && room.ready.includes(memberId);
  const canStart = actions.includes("match.start");
  const canReady = actions.includes("room.ready");
  const count = players.length;
  const message = !game ? (actions.includes("room.configure") ? "Выберите игру" : "Ведущий выбирает игру")
    : count < game.players.min ? `Нужно игроков: ${game.players.min} · Сейчас: ${count}`
    : count > game.players.max ? "Слишком много игроков для этой игры"
    : canStart ? "Все готовы!"
    : count === room.ready.length ? "Все готовы · Ждём ведущего"
    : `Готовы ${room.ready.length} из ${count}`;
  return <div className="lobby-bar">
    <div className="mx-auto grid max-w-[600px] items-center gap-2 md:flex md:justify-center md:gap-6">
      <p role="status" className="text-center text-sm font-extrabold md:text-base">{message}</p>
      {(canReady || canStart) && <div className="flex flex-1 items-center gap-3">
        {canReady && <Button variant={ready ? "confirm" : "primary"} aria-pressed={ready}
          className={canStart ? "border-0 bg-transparent px-1 text-sm text-[#88331c] shadow-none" : "flex-1 gap-1.5"}
          onClick={() => send("room.ready", { lobbyId, ready: String(!ready) })}>
          {canStart ? "Отменить готовность" : ready ? <><ReadinessIcon ready />Готов · Отменить</> : "Я готов"}
        </Button>}
        {canStart && <Button className="flex-1 px-2" onClick={() => send("match.start", { lobbyId, hostEpoch })}>Начать игру</Button>}
      </div>}
    </div>
  </div>;
}

export function Lobby({ code, room, send, animate, children }: Props) {
  const [dialog, open] = useState<"seat" | "pair" | "controls">();
  const close = () => open(undefined);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const { actions, players, memberId, hostEpoch, match, phase, standings } = room;
  const game = room.catalog.find(item => item.id === room.selectedGameId);
  const live = match?.status === "LIVE";
  const successors = players.filter(p => p.id !== room.hostId);
  const transfer = actions.includes("host.transfer");
  const unseated = memberId && !players.some(p => p.id === memberId);
  const [target, setTarget] = useState("");
  function present(next: RoomSnapshot["phase"]) {
    send("room.present", { lobbyId: room.lobbyId, hostEpoch, phase: next });
  }
  function control(action: string) {
    send(action, { hostEpoch, target, ...(live ? { matchId: match.id } : {}) });
    close();
  }
  return <div className={phase === "LOBBY" && !live ? "lobby-shell" : undefined}>
    <Header>
      {actions.includes("pairing.start") && <button className="link" onClick={() => open("pair")}>Телефон ведущего</button>}
      {unseated && <Button onClick={() => open("seat")}>Занять место</Button>}
      <Button variant="secondary" className="gap-1.5 px-3" aria-haspopup="dialog" onClick={() => open("controls")}>
        Комната {phase === "LOBBY" && !live ?
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg> : code}
      </Button>
    </Header>
    {live ? <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{room.catalog.find(g => g.id === match.gameId)?.title}</h1>
        {room.mode === "DISPLAY" ? <p>Общий экран</p> : !actions.includes("match.leave") &&
          <p>Игра уже идёт. Вы сможете играть со следующей партии.</p>}
      </div>
      {children}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {actions.includes("match.finish") && <Button variant="secondary" onClick={() => setConfirmFinish(true)}>
          Завершить партию</Button>}
        {confirmFinish && <Modal title="Завершить партию?" close={() => setConfirmFinish(false)}>
          <p className="mb-4">Угадавшие сохранят очки. Остальные получат 0.</p>
          <Button onClick={() => {
            setConfirmFinish(false);
            send("match.finish", { matchId: match.id, roundId: match.roundId, hostEpoch });
          }}>Завершить партию</Button>
        </Modal>}
        {actions.includes("match.leave") && <button className="link" onClick={() => send("match.leave", { matchId: match.id })}>Покинуть партию</button>}
      </div>
    </div> : phase !== "LOBBY" ? <div className="grid gap-5">
      <Evening animate={animate} room={room} present={present} />
      {phase === "RESULTS" && children}
    </div> :
      <>
        <div className="grid items-start gap-4 pb-8 md:grid-cols-[1fr_1.18fr] md:gap-6">
          <div className="grid min-w-0 gap-4 md:gap-5">
            <Invitation code={code} />
            <GameChoice room={room} send={send} game={game} />
          </div>
          <Players room={room} />
          {!!standings.length && <Card className="grid gap-4 md:col-start-2">
            <h2 className="text-xl font-extrabold">Рейтинг вечера</h2>
            <Standings players={rank(standings)} />
            {actions.includes("room.present") && <Button onClick={() => present("FINALE")}>Завершить вечер</Button>}
          </Card>}
        </div>
        <LobbyBar room={room} send={send} game={game} />
      </>}
    {dialog && <Modal form={dialog === "seat"} title={dialog === "controls" ? "Комната " + code : dialog === "pair" ? "Управление" : "Участие"} close={close}>
      {dialog === "pair" ? <DisplayPairing code={code} onCancel={close} /> :
        dialog === "seat" ? <Entry code={code} seat mode="PLAYER" onEntered={() => location.reload()} onCancel={close} /> :
          <div className="grid gap-3">
            {transfer && <>
              <label>Следующий ведущий
                <select className="block min-h-12 w-full rounded-xl border-2 px-2" value={target} onChange={event => setTarget(event.target.value)}>
                  <option value="">Выберите игрока</option>
                  {successors.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}
                </select>
              </label>
              <Button disabled={!target} onClick={() => control("host.transfer")}>Передать управление</Button>
            </>}
            {actions.includes("host.claim") && <>
              <p>Если ведущий отключён три минуты, можно взять управление.</p>
              <Button onClick={() => control("host.claim")}>Стать ведущим</Button>
            </>}
            {actions.includes("room.leave") && <Button variant="secondary" disabled={transfer && !target} onClick={() => control("room.leave")}>
              {transfer ? "Передать и выйти" : memberId === room.hostId || room.mode === "DISPLAY" ? "Закрыть комнату" : "Выйти из комнаты"}
            </Button>}
            <Link className="link home-link" href="/">На главную</Link>
          </div>}
    </Modal>}
  </div>;
}
