import type { Manifest } from "@games/sdk";

export const manifest = {
  id: "words", title: "Слова", players: { min: 3, max: 12 },
  rules: "Каждый загадывает слово другому игроку. На своём экране вы увидите все слова, кроме своего.\n\nПо очереди задавайте вслух вопросы, на которые можно ответить «да» или «нет». Когда друзья подтвердят, что вы угадали, отметьте это на телефоне. Теперь вы видите все слова.\n\nПервый угадавший получает 100 очков. За каждое следующее место дают на равную долю меньше. Не угадали до конца партии — 0 очков.",
  settings: { hiddenRecipients: { label: "Скрыть, кому загадываем слова", default: false } },
  release: "1.0.0", sdkMajor: 1, stateVersion: 1,
} satisfies Manifest;

export type View = {
  phase: "setup" | "guessing" | "finished";
  startedAt: number | null;
  players: {
    memberId: string;
    ready: boolean;
    left: boolean;
    word?: string;
    place?: number;
    durationMs?: number;
  }[];
  assignment?: { version: string; recipient?: string; changed: boolean; previousWord?: string };
  self?: string;
};

export type Actions = {
  "words.submit": { version: string; word: string };
  "words.guess": Record<string, never>;
};
