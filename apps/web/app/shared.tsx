import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import type { Manifest } from "@games/sdk";

function onBackdrop(event: React.MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

export function Modal({ title, children, close, form }: { form?: boolean; title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  function dismiss() {
    if (!ref.current?.querySelector("form fieldset[disabled], [aria-busy=true]")) close();
  }
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title}
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onPointerDown={event => { pressedOutside.current = onBackdrop(event); }}
    onClick={event => {
      if (pressedOutside.current && onBackdrop(event)) dismiss();
      pressedOutside.current = false;
    }}
    className="m-auto w-[min(94vw,460px)] rounded-3xl border-2 bg-[var(--paper)] p-5 text-inherit backdrop:bg-black/50">
    {!form && <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-xl font-extrabold">{title}</h2>
      <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center" aria-label="Закрыть" onClick={dismiss}>
        <svg aria-hidden width="20" height="20" viewBox="0 0 20 20">
          <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>}
    {children}
  </dialog>;
}

export function Header({ children }: { children?: ReactNode }) {
  return <header className="flex min-h-20 flex-wrap items-center justify-between gap-2 py-3 md:min-h-24">
    <Link className="brand" href="/">Игротека</Link>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </header>;
}

export function Cover({ game }: { game: Manifest }) {
  return <div aria-hidden className="cover" style={game.cover ? { backgroundImage: 'url("' + game.cover + '")' } : undefined} />;
}

export function Shelf({ catalog, select }: { catalog: Manifest[]; select: (game: Manifest) => void }) {
  return <div className="grid gap-4">
    {catalog.map(game => <button key={game.id} className="tile" onClick={() => select(game)}>
      <Cover game={game} />
      <span className="grid gap-1 p-4">
        <strong className="text-xl">{game.title}</strong>
        <span>{game.players.min}–{game.players.max} игроков</span>
      </span>
    </button>)}
    {!catalog.length && <p className="muted">Игры скоро появятся. Уже можно создать комнату и пригласить друзей.</p>}
  </div>;
}
