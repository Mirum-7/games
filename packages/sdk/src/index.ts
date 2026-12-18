export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type Data = Record<string, Json>;

export type Manifest = {
  id: string;
  title: string;
  rules: string;
  cover?: string;
  players: { min: number; max: number };
  settings: Record<string, { label: string; default: Json }>;
  release: string;
  sdkMajor: number;
  stateVersion: number;
};
