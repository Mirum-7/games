"use client";

import { createContext, useContext, type ComponentType } from "react";
import type { Data, Manifest } from "../index";

export type ClientGame = { manifest: Manifest; Screen: ComponentType; Display?: ComponentType };

type Session = {
  view: Data;
  actions: readonly string[];
  send(name: string, input: Data): void;
};

const Current = createContext<Session | null>(null);
export const GameProvider = Current.Provider;

/** Bind the public view and action map shared by this game's entries. */
export function useGame<View extends Data, Actions extends Record<string, Data>>() {
  const session = useContext(Current);
  if (!session) throw new Error("Missing game provider");
  return {
    view: session.view as View,
    actions: session.actions as readonly (keyof Actions & string)[],
    send: <K extends keyof Actions & string>(name: K, input: Actions[K]) => session.send(name, input),
  };
}
