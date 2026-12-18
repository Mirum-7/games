export type Actor = {
  host: boolean;
  mode: "PLAYER" | "DISPLAY";
  seated: boolean;
  participant: boolean;
  eligible: boolean;
};

// The caller verifies room access and derives these facts from current server state.
export function can(actor: Actor, action: string): boolean {
  const player = actor.mode === "PLAYER" && actor.seated;
  switch (action) {
    case "pair":
      return actor.host && actor.mode === "DISPLAY";
    case "manage":
      return actor.host;
    case "ready":
      return player;
    case "claim":
      return player && !actor.host;
    case "private":
      return player && actor.participant;
    case "vote":
      return player && actor.participant && actor.eligible;
    default:
      return false;
  }
}
