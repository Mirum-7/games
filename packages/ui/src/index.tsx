"use client";

import { animate } from "animejs";
import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

// Adapt the shadcn button variant pattern to native controls and Igroteka tokens.
const button = cva(
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)] enabled:active:translate-y-0.5 enabled:active:shadow-none disabled:cursor-not-allowed disabled:opacity-50",
  { variants: { variant: {
    primary: "bg-[var(--action)]",
    secondary: "bg-[var(--paper)]",
    confirm: "bg-[var(--mint)]",
  } }, defaultVariants: { variant: "primary" } },
);

/** Main action, secondary option or explicit confirmation. Defaults to a non-submit button. */
export function Button({ variant, className, type = "button", ...props }:
  ComponentProps<"button"> & VariantProps<typeof button>) {
  return <button type={type} className={twMerge(button({ variant }), className)} {...props} />;
}

/** Place content or controls together on a themed surface. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={twMerge("rounded-[20px] border-2 bg-[var(--paper)] p-5 shadow-[var(--lift)]", className)} {...props} />;
}

/** Private entry with a persistent accessible label and an optional inline error. */
export function Field({ label, error, className, ...props }: ComponentProps<"input"> & {
  label: string;
  error?: string;
}) {
  return <label className="grid gap-2 font-extrabold">
    {label}
    <input {...props} aria-invalid={!!error}
      className={twMerge(clsx("igroteka-field min-h-12 min-w-0 rounded-xl border-2 bg-white px-3", error && "border-red-800"), className)} />
    {error && <span role="alert" className="text-red-800">{error}</span>}
  </label>;
}

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { label: string };

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return <label className="flex min-h-11 cursor-pointer items-center gap-3 has-disabled:cursor-default">
    <input {...props} type="checkbox" className={twMerge("igroteka-checkbox", className)} />
    {label}
  </label>;
}

function avatarTraits(avatar: string) {
  const slot = /^face-(\d+)$/.exec(avatar);
  if (slot) {
    const index = Number(slot[1]);
    const color = index % 6;
    const expression = (color + Math.floor(index / 6)) % 4;
    return { color, group: Math.floor(index / 24), closedEyes: expression < 2, smile: expression % 2 === 0 };
  }
  // Keep the original appearance for rooms created before palette assignment.
  let seed = 0;
  for (const char of avatar) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  return { color: seed % 6, group: 0, closedEyes: seed % 5 < 2, smile: seed % 7 < 3 };
}

/** Decorative avatar keyed by the stable public avatar value. Pair with a visible name. */
export function Avatar({ avatar }: { avatar: string }) {
  const { color, group, closedEyes, smile } = avatarTraits(avatar);
  const colors = ["#ffcf50", "#ffa8c7", "#80e1bd", "#c6b4ff", "#ffad84", "#95cfff"];
  return <svg viewBox="-40 -40 80 80" aria-hidden="true" width="48" height="48" className="shrink-0">
    <g transform={`rotate(${color % 2 ? 7 : -7})`} stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
      <rect x="-32" y="-32" width="64" height="64" rx={[15, 24, 32][color % 3]} fill={colors[color]} />
      <path d={closedEyes ? "M-14 -4q4 -7 8 0 M6 -4q4 -7 8 0" : "M-9 -6v4 M9 -6v4"} fill="none" />
      <path d={smile ? "M-6 6Q0 14 6 6" : "M-8 5Q0 7 8 5Q0 23 -8 5Z"} fill="currentColor" />
    </g>
    {group > 0 && <g>
      <circle cx="24" cy="24" r="15" fill="currentColor" />
      <text x="24" y="30" textAnchor="middle" fill="white" fontSize="18">{group + 1}</text>
    </g>}
  </svg>;
}

/** The host supplies elapsed seconds so displays and phones use the same clock. */
export function Timer({ seconds }: { seconds: number }) {
  const time = Math.max(0, Math.floor(seconds));
  return <time dateTime={`PT${time}S`} className="font-extrabold tabular-nums">
    {Math.floor(time / 60)}:{String(time % 60).padStart(2, "0")}
  </time>;
}

type Player = { id: string; avatar: string; name: string; rank: number; score: number };

/** Pass authorized standings in display order. Stable IDs preserve identity during movement. */
export function Standings({ players }: { players: readonly Player[] }) {
  const list = useRef<HTMLOListElement>(null);
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animations: ReturnType<typeof animate>[] = [];
    for (const row of list.current!.children) {
      const id = row.getAttribute("data-player")!;
      const top = (row as HTMLElement).offsetTop;
      const previous = positions.current.get(id);
      next.set(id, top);
      if (!reduced && previous !== undefined && previous !== top) {
        animations.push(animate(row, { y: [previous - top, 0], duration: 350, ease: "outCubic" }));
      }
    }
    positions.current = next;
    return () => { for (const animation of animations) animation.revert(); };
  }, [players]);
  return <ol ref={list} aria-label="Таблица лидеров" className="grid gap-3">
    {players.map(player => <li key={player.id} data-player={player.id}
      className="flex items-center gap-2 rounded-2xl border-2 bg-[var(--paper)] p-2 text-[clamp(1rem,2vw,2rem)]">
      <span><span className="sr-only">Место </span>{player.rank}</span>
      <Avatar avatar={player.avatar} />
      <strong className="min-w-0 grow">{player.name}</strong>
      <span className="shrink-0 rounded-xl bg-[var(--mint)] px-2 py-1 font-extrabold">
        <span className="sr-only">Очки </span>{Math.round(player.score)}
      </span>
    </li>)}
  </ol>;
}
