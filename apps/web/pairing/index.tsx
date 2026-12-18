"use client";

import { Button, Card } from "@games/ui";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { resume } from "../entry/api";
import { pair, pairingUrl } from "./api";

type Props = { code: string; onCancel: () => void };
type Phone = Props & { token: string; onEntered: (code: string) => void };

function MatchCode({ value }: { value: string }) {
  return <strong className="block text-center text-4xl tracking-widest">{value}</strong>;
}

export function DisplayPairing({ code, onCancel }: Props) {
  const [request, setRequest] = useState<Awaited<ReturnType<typeof pair>>>();
  const [status, setStatus] = useState<"waiting" | "confirming" | "done" | "failed">("waiting");

  useEffect(() => {
    if (status !== "waiting") return;
    let active = true;
    const expiry = setTimeout(() => setStatus("failed"), 120000);
    async function poll(requestId?: string) {
      try {
        const result = requestId
          ? await pair(code, "pairing.status", { requestId })
          : await pair(code, "pairing.start", {});
        if (!active) return;
        if (result.token || result.matchCode) setRequest(result);
        if (!result.matchCode) timer = setTimeout(() => poll(result.requestId), 1500);
      } catch {
        if (active) setStatus("failed");
      }
    }
    let timer = setTimeout(() => poll(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(expiry);
    };
  }, [code, status]);

  async function confirm() {
    if (!request?.matchCode || status !== "waiting") return;
    setStatus("confirming");
    try {
      await pair(code, "pairing.confirm", { requestId: request.requestId, matchCode: request.matchCode });
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  }

  return <div className="grid gap-4" aria-busy={status === "confirming"}>
    <h2 className="text-2xl font-extrabold">Телефон ведущего</h2>
    {status === "done" ? <p role="status">Телефон подключён</p> :
      status === "failed" ? <p role="alert">Запрос недоступен. Проверьте подключение телефона или откройте новый QR-код.</p> :
      request?.matchCode ? <>
        <p>Сверьте код на своём телефоне. Подтвердите только при совпадении — телефон получит права ведущего.</p>
        <MatchCode value={request.matchCode} />
        <Button onClick={confirm} disabled={status === "confirming"}>Коды совпадают, подключить</Button>
      </> : request?.token ? <>
        <p>Отсканируйте своим телефоном в течение двух минут. Этот код только для ведущего.</p>
        <QRCodeSVG value={pairingUrl(location.origin, code, request.token)} title="Подключить телефон ведущего"
          size={256} marginSize={4} className="mx-auto h-auto max-w-full" />
      </> : <p role="status">Готовим QR-код…</p>}
    <Button variant="secondary" onClick={onCancel} disabled={status === "confirming"}>Закрыть</Button>
  </div>;
}

export function PhonePairing({ code, token, onEntered, onCancel }: Phone) {
  const [matchCode, setMatchCode] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const deadline = Date.now() + 120000;
    async function poll(scan: boolean) {
      try {
        if (scan) {
          const result = await pair(code, "pairing.scan", { token });
          if (active) setMatchCode(result.matchCode);
        } else if (await resume(code) === "PLAYER") {
          if (active) onEntered(code);
          return;
        }
        if (!active) return;
        if (Date.now() >= deadline) setFailed(true);
        else timer = setTimeout(() => poll(false), 1500);
      } catch {
        if (active) setFailed(true);
      }
    }
    let timer = setTimeout(() => poll(true), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [code, token, onEntered]);

  return <Card className="mx-auto grid max-w-md gap-4">
    <h1 className="text-2xl font-extrabold">Телефон ведущего</h1>
    {failed ? <p role="alert">Не удалось подключиться. Проверьте связь и отсканируйте новый QR-код на общем экране.</p> :
      matchCode ? <>
        <MatchCode value={matchCode} />
        <p role="status">Если коды совпадают, подтвердите подключение на общем экране.</p>
      </> : <p role="status">Подключаемся…</p>}
    <Button variant="secondary" onClick={onCancel}>На главную</Button>
  </Card>;
}
