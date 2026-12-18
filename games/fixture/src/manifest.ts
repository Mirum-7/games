import type { Manifest } from "@games/sdk";

export const manifest = {
  id: "fixture", title: "Тест", rules: "Завершите раунд", players: { min: 2, max: 12 },
  settings: {}, release: "1.0.0", sdkMajor: 1, stateVersion: 1,
} satisfies Manifest;
