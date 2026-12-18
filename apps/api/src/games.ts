import { Registry } from "@games/sdk/server";
import { words } from "@games/words/server";

export const games = new Registry([words]);
