"use client";

import { Button, Card, Field } from "@games/sdk/ui";

/** Mount with the assignment version as key so a replacement starts with an empty draft. */
export function WordEntry({ recipient, onConfirm }: { recipient?: string; onConfirm(word: string): void }) {
  return <Card className="mx-auto max-w-md">
    <form className="grid gap-5" onSubmit={event => {
      event.preventDefault();
      const word = String(new FormData(event.currentTarget).get("word") ?? "").trim();
      if (word) onConfirm(word);
    }}>
      <h2 className="text-2xl font-extrabold">Загадайте слово</h2>
      <Field label={recipient ? "Слово для игрока " + recipient : "Ваше слово"} name="word"
        required pattern=".*\S.*" autoComplete="off" placeholder="Например, мороженое" />
      <Button type="submit">Загадать</Button>
    </form>
  </Card>;
}
