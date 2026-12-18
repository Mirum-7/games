"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, timeout } from "../api";
import type { Manifest } from "@games/sdk";
import { Button, Card, Field } from "@games/ui";
import { games, GameContext } from "../games";
import { Entry, resume } from "../entry";
import { PhonePairing } from "../pairing";
import { ModeConflict, RoomView } from "../realtime/RoomView";
import { Header, Modal, Shelf } from "./shared";
import { Lobby } from "./Lobby";

function home() { location.replace("/"); }
function entered(code: string) { location.replace("/?room=" + encodeURIComponent(code)); }

function Home() {
  const router = useRouter();
  const [dialog, setDialog] = useState<"create" | "join" | "display" | Manifest>();
  const [catalog, setCatalog] = useState<Manifest[] | null>();
  useEffect(() => {
    void api().catalog.post(undefined, timeout())
      .then(({ data }) => setCatalog(data && "catalog" in data ? data.catalog : null)).catch(() => setCatalog(null));
  }, []);
  const close = () => setDialog(undefined);
  const display = dialog === "display";
  return <>
    <Header>
      <Button variant="secondary" className="px-3 text-sm" onClick={() => setDialog("join")}>Войти по коду</Button>
    </Header>
    <div className="grid gap-7 md:grid-cols-2 md:gap-[4%]">
      <Card className="hero">
        <h1>Игры для<br />своих</h1>
        <p>Выберите игру, соберите друзей и начинайте вечер.</p>
        <Button className="gap-2 bg-[var(--ink)] text-white" onClick={() => setDialog("create")}>
          <svg aria-hidden className="shrink-0" width="18" height="18" viewBox="0 0 18 18">
            <path d="M3 9h12M9 3v12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          Создать комнату
        </Button>
        <button className="link" onClick={() => setDialog("display")}>Общий экран</button>
      </Card>
      <section>
        <h2 className="mb-4 text-2xl font-extrabold">На полке</h2>
        {catalog ? <Shelf catalog={catalog} select={setDialog} /> : catalog === null ?
          <p role="alert">Не удалось загрузить игры. <button className="link" onClick={home}>Повторить</button></p> :
          <p role="status">Загружаем игры…</p>}
      </section>
    </div>
    {dialog && <Modal form={dialog === "create"} title={typeof dialog === "object" ? dialog.title : display ? "Общий экран" :
      dialog === "join" ? "Войти по коду" : "Создать комнату"} close={close}>
      {typeof dialog === "object" ? <p className="whitespace-pre-line">{dialog.rules}</p> :
        dialog === "create" ? <Entry mode="PLAYER" onEntered={entered} onCancel={close} /> :
          <form className="grid gap-4" onSubmit={event => {
            event.preventDefault();
            const code = String(new FormData(event.currentTarget).get("code")).toUpperCase();
            router.push("/?room=" + encodeURIComponent(code) + (display ? "&display=1" : ""));
          }}>
            <Field label="Код комнаты" name="code" className="uppercase tracking-widest" autoComplete="off"
              required maxLength={6} pattern="[a-zA-Z2-9]{6}" placeholder="6 символов" />
            <Button type="submit">{display ? "Подключить экран" : "Продолжить"}</Button>
            {display && <Button variant="secondary" onClick={() => router.push("/?display=1")}>Создать на общем экране</Button>}
          </form>}
    </Modal>}
  </>;
}

function enteredDisplay(code: string) { location.replace("/?room=" + encodeURIComponent(code) + "&display=1"); }

function Room({ code, display }: { code: string; display: boolean }) {
  const mode = display ? "DISPLAY" : "PLAYER";
  const [binding, setBinding] = useState<Awaited<ReturnType<typeof resume>> | "failed">();
  const [token, setToken] = useState("");
  useEffect(() => {
    let active = true;
    const secret = new URLSearchParams(location.hash.slice(1)).get("pair");
    if (secret && !display) {
      queueMicrotask(() => {
        if (!active) return;
        history.replaceState(history.state, "", location.pathname + location.search);
        setToken(secret);
      });
    } else {
      void resume(code).then(result => { if (active) setBinding(result); })
        .catch(() => { if (active) setBinding("failed"); });
    }
    return () => { active = false; };
  }, [code, display]);
  if (token) return <PhonePairing code={code} token={token} onEntered={entered} onCancel={home} />;
  if (binding === undefined) return <p role="status">Подключаемся…</p>;
  if (binding === "failed") return <><Header /><Button onClick={() => location.reload()}>Повторить подключение</Button></>;
  if (!binding) return <><Header /><Entry mode={mode} code={code} onEntered={display ? enteredDisplay : entered} onCancel={home} /></>;
  if (binding !== mode) return <ModeConflict />;
  return <RoomView code={code} mode={mode} games={games}>
    {(room, send, animate, screen) => <Lobby animate={animate} code={code} room={room} send={send}>
      <GameContext room={room}>{screen}</GameContext>
    </Lobby>}
  </RoomView>;
}

function Route() {
  const params = useSearchParams();
  const code = params.get("room")?.toUpperCase();
  const display = params.has("display");
  if (!code) return display ? <><Header /><Entry mode="DISPLAY" onEntered={enteredDisplay} onCancel={home} /></> : <Home />;
  if (!/^[A-Z2-9]{6}$/.test(code)) return <><Header /><p>Проверьте код приглашения. <Link className="home-link" href="/">На главную</Link></p></>;
  return <Room key={code + display} code={code} display={display} />;
}

export default function Page() {
  return <main><Suspense fallback={<p role="status">Загрузка…</p>}><Route /></Suspense></main>;
}
