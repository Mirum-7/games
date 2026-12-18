"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Card, Field } from "@games/ui";
import { enter, entryCommand, failure, type EntryTarget } from "./api";

export { resume } from "./api";

type Props = EntryTarget & { onEntered: (code: string) => void; onCancel: () => void };

export function Entry({ code, mode, seat, onEntered, onCancel }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const previous = useRef<ReturnType<typeof entryCommand>>(undefined);
  const display = mode === "DISPLAY";
  const title = seat ? "Занять место" : display ? "Общий экран" : code ? "Войти в комнату" : "Новая комната";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    if (!seat && (!display || !code) && !name) return setError("Введите имя.");
    const password = String(values.get("password") ?? "");
    previous.current = entryCommand({ code, mode, seat, name, password }, previous.current);
    setPending(true);
    setError("");
    const result = await enter(previous.current).catch(() => ({ error: failure(0, !code) }));
    setPending(false);
    if ("code" in result && result.code) onEntered(result.code);
    else setError(result.error ?? failure(0, !code));
  }

  return <Card className="mx-auto w-full max-w-md">
    <form onSubmit={submit}>
      <fieldset disabled={pending} className="grid min-w-0 gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
        {code && <p>Код комнаты <strong className="tracking-widest">{code}</strong></p>}
        {display && <p>Экран покажет ход игры. Подключайтесь с телефонов, чтобы играть.</p>}
        {!seat && (!code || !display) && <Field label={display ? "Имя ведущего" : "Ваше имя"}
          name="name" autoComplete="nickname" maxLength={40} required />}
        {!code && <Field label="Пароль для создания (если нужен)" name="password"
          type="password" autoComplete="current-password" maxLength={256} />}
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <Button type="submit">{pending ? "Подключаемся…" : seat ? "Занять место" :
          !code ? "Создать комнату" : display ? "Подключить экран" : "Войти"}</Button>
        <Button variant="secondary" onClick={onCancel}>Отмена</Button>
      </fieldset>
    </form>
  </Card>;
}
