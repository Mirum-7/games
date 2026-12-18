import Link from "next/link";
import { useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Avatar, Button, Card, Standings } from "@games/ui";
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
  return <Card className="border-dashed bg-[#fff1bd]">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="muted">Код комнаты</p><strong className="text-3xl tracking-wider">{code}</strong></div>
      <div className="flex gap-2">
        <Button className="px-3" variant="secondary" onClick={copy} aria-label="Скопировать ссылку" title="Скопировать ссылку">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2" />
          </svg>
          <span className="hidden lg:inline">Скопировать ссылку</span></Button>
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

function Players({ room }: { room: RoomSnapshot }) {
  const { players, ready, hostId, memberId } = room;
  return <Card className="md:col-start-2 md:row-span-2 md:row-start-1">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-extrabold">Игроки · {players.length}</h2>
      <span className="muted">Готовы {ready.length} из {players.length}</span>
    </div>
    {!players.length && <p>Пригласите игроков по коду или ссылке.</p>}
    {players.map(p => <div key={p.id} className="flex items-center gap-2 border-b border-dashed border-[#ded3bc] py-2 last:border-0">
      <Avatar avatar={p.avatar} />
      <strong className="min-w-0 grow">{p.name}{p.id === memberId && " (вы)"}
        {p.id === hostId && <span className="muted block">Ведущий</span>}</strong>
      <span className={'rounded-full px-3 py-1 text-sm ' + (ready.includes(p.id) ? 'bg-[#aff0d7]' : 'bg-[#ffe6a3]')}>
        {ready.includes(p.id) ? "Готов" : "Ждём"}
      </span>
    </div>)}
  </Card>;
}

function GameChoice({ room, send }: Pick<Props, "room" | "send">) {
  const { actions, catalog, selectedGameId, lobbyId, hostEpoch, memberId, players } = room;
  const [detail, setDetail] = useState<Manifest | "catalog">();
  const game = catalog.find(g => g.id === selectedGameId);
  const configure = actions.includes("room.configure");
  const ready = !!memberId && room.ready.includes(memberId);
  function choose(item: Manifest) {
    const settings = Object.fromEntries(Object.entries(item.settings).map(([key, spec]) => [key, spec.default]));
    send("room.configure", { lobbyId, hostEpoch, gameId: item.id, settings: JSON.stringify(settings) });
    setDetail(undefined);
  }
  return <Card className="grid gap-3">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-xl font-extrabold">Игра вечера</h2>
      {game && <button className="link" onClick={() => setDetail("catalog")}>{configure ? "Сменить" : "Все игры"}</button>}
    </div>
    {game ? <>
      <Cover game={game} />
      <h3 className="text-2xl font-extrabold">{game.title}</h3>
      <p>{game.players.min}–{game.players.max} игроков</p>
      <button className="link justify-self-start" onClick={() => setDetail(game)}>Правила</button>
      {Object.entries(game.settings).map(([key, spec]) => {
        const settings = room.settings;
        if (typeof spec.default !== "boolean" || !settings || typeof settings !== "object" || Array.isArray(settings)) return null;
        return <label key={key} className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5" checked={settings[key] === true} disabled={!configure}
            onChange={event => send("room.configure", {
              lobbyId, hostEpoch, gameId: game.id, settings: JSON.stringify({ ...settings, [key]: event.target.checked }),
            })} />
          {spec.label}
        </label>;
      })}
      {actions.includes("room.ready") && <Button variant={ready ? "confirm" : "primary"}
        aria-pressed={ready} onClick={() => send("room.ready", { lobbyId, ready: String(!ready) })}>
        {ready ? "✓ Готов · отменить" : "Я готов"}</Button>}
      {configure && (actions.includes("match.start") ?
        <Button onClick={() => send("match.start", { lobbyId, hostEpoch })}>Начать игру</Button> :
        <p className="muted">{players.length < game.players.min ? "Пока мало игроков" :
          players.length > game.players.max ? "Слишком много игроков для этой игры" : "Ждём готовности всех игроков"}</p>)}
    </> : <>
      {!!catalog.length && <p>{configure ? "Выберите игру" : "Ведущий выбирает игру"}</p>}
      <Shelf catalog={catalog} select={configure ? choose : setDetail} />
    </>}
    {detail && <Modal title={detail === "catalog" ? "Все игры" : detail.title} close={() => setDetail(undefined)}>
      {detail === "catalog" ? <Shelf catalog={catalog} select={configure ? choose : setDetail} /> :
        <p className="whitespace-pre-line">{detail.rules}</p>}
    </Modal>}
  </Card>;
}

export function Lobby({ code, room, send, animate, children }: Props) {
  const [dialog, open] = useState<"seat" | "pair" | "controls">();
  const close = () => open(undefined);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const { actions, players, memberId, hostEpoch, match, phase, standings } = room;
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
  return <>
    <Header>
      {actions.includes("pairing.start") && <button className="link" onClick={() => open("pair")}>Телефон ведущего</button>}
      {unseated && <Button onClick={() => open("seat")}>Занять место</Button>}
      <Button variant="secondary" className="px-3" onClick={() => open("controls")}>Комната {code}</Button>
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
      <div className="grid items-start gap-5 md:grid-cols-[1.15fr_1fr]">
        <Invitation code={code} />
        <Players room={room} />
        <GameChoice room={room} send={send} />
        {!!standings.length && <Card className="grid gap-4 md:col-start-2">
          <h2 className="text-xl font-extrabold">Рейтинг вечера</h2>
          <Standings players={rank(standings)} />
          {actions.includes("room.present") && <Button onClick={() => present("FINALE")}>Завершить вечер</Button>}
        </Card>}
      </div>}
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
            <Link className="link" href="/">На главную</Link>
          </div>}
    </Modal>}
  </>;
}
