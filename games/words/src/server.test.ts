import { expect, test } from "bun:test";
import { contract, scenario } from "@games/sdk/testing";
import { words } from "./server";
import type { View } from "./manifest";

const settings = { hiddenRecipients: false };
contract(words, settings);

function match(count = 3, hiddenRecipients = false, seed = 1) {
  const ctx = scenario(words, count, seed);
  let current = words.start(ctx, { hiddenRecipients });
  const load = () => words.load(current.state, words.manifest.stateVersion);
  const view = (id?: string) => load().project(id).view as View;
  function submit(memberId: string, word = "secret-" + memberId, version = view(memberId).assignment!.version) {
    current = load().act(ctx, { memberId, name: "words.submit", input: { word, version } });
  }
  function guess(memberId: string) {
    return current = load().act(ctx, { memberId, name: "words.guess", input: {} });
  }
  function leave(id: string) {
    ctx.players = ctx.players.filter(player => player !== id);
    return current = load().leave(ctx, id);
  }
  return { ctx, load, view, submit, guess, leave };
}

test.each([1, 2026, 987654321])("single cycle and private views for all player counts (seed %i)", seed => {
  for (let count = 3; count <= 12; count++) {
    const { ctx, view, submit, load } = match(count, false, seed);
    expect(load().finish).toBeUndefined();
    const seen = new Set<string>();
    let author = "p0";
    for (let i = 0; i < count; i++) {
      seen.add(author);
      const recipient = view(author).assignment!.recipient!;
      submit(author, "word-for-" + recipient + ".");
      author = recipient;
    }
    expect(seen.size).toBe(count);
    expect(author).toBe("p0");
    expect(JSON.stringify(load().project())).not.toContain("word-for-");
    for (const id of ctx.players) {
      expect(JSON.stringify(load().project(id))).not.toContain("word-for-" + id + ".");
      for (const p of view(id).players) {
        expect(p.word).toBe(p.memberId === id ? undefined : "word-for-" + p.memberId + ".");
      }
    }
  }
});

test("hidden recipients stay hidden after reassignment, old submissions expire and reuse requires confirmation", () => {
  const { ctx, submit, view, leave } = match(5, true);
  const visible = match(5);
  const first = visible.view("p0").assignment!.recipient!;
  const second = visible.view(first).assignment!.recipient!;
  const version = view("p0").assignment!.version;
  expect(view("p0").assignment).toEqual({ version, changed: false });
  submit("p0");
  for (const id of ctx.players) expect(JSON.stringify(view(id))).not.toContain("secret-");
  leave(first);
  const next = view("p0").assignment!;
  expect(next.recipient).toBeUndefined();
  expect(next).toMatchObject({ changed: true, previousWord: "secret-p0" });
  expect(() => submit("p0", "late", version)).toThrow(expect.objectContaining({ status: 409 }));
  leave(second);
  expect(() => submit("p0", "late", next.version)).toThrow(expect.objectContaining({ status: 409 }));
  for (const id of ctx.players.slice(1)) submit(id);
  expect(view().phase).toBe("setup");
  expect(JSON.stringify(view())).not.toContain("secret-");
  submit("p0", view("p0").assignment!.previousWord!);
  expect(view().phase).toBe("guessing");
  expect(view("p0").players.some(p => p.word === "secret-p0")).toBe(true);
});

test("setup removes one link only, cancels below three and excludes setup departures from scoring", () => {
  const { ctx, submit, view, leave, load } = match(4);
  const removed = view("p0").assignment!.recipient!;
  const successor = view(removed).assignment!.recipient!;
  for (const id of ctx.players) if (id !== removed) submit(id);
  leave(removed);
  expect(view("p0").assignment?.recipient).toBe(successor);
  submit("p0", "new-word");
  expect(view().phase).toBe("guessing");
  expect(load().finish!(ctx)).toMatchObject({ results: ctx.players.map(memberId => ({ memberId, points: 0 })) });
  expect(match().leave("p0").status).toBe("CANCELLED");
});

test("first confirmation determines time and place, departures preserve awards and can complete guessing", () => {
  const { ctx, view, guess, submit, load, leave } = match(4);
  ctx.now = 700;
  for (const id of ctx.players) submit(id);
  ctx.now = 1500;
  guess("p0");
  expect(() => guess("p0")).toThrow();
  expect(view("p0").players.every(p => p.word)).toBe(true);
  expect(load().project("p0").actions).toEqual([]);
  leave("p0");
  expect(JSON.stringify(view("p0"))).not.toContain("secret-");
  guess("p1");
  expect(view("p1").players.some(p => p.word === "secret-p0")).toBe(true);
  leave("p2");
  const final = leave("p3");
  expect(final.status).toBe("FINISHED");
  if (final.status !== "FINISHED") throw new Error();
  expect(final.results).toEqual(expect.arrayContaining([
    { memberId: "p0", points: 100, place: 1, durationMs: 800 },
    { memberId: "p1", points: 75, place: 2, durationMs: 800 },
    { memberId: "p2", points: 0 }, { memberId: "p3", points: 0 },
  ]));
  expect(view().players.every(p => p.word)).toBe(true);
});

test("host can stop guessing early and normal completion keeps fractional awards", () => {
  const { ctx, guess, submit, load } = match();
  for (const id of ctx.players) submit(id);
  guess("p0");
  guess("p1");
  expect(load().finish!(ctx)).toMatchObject({
    results: expect.arrayContaining([{ memberId: "p2", points: 0 }]),
  });
  expect(guess("p2")).toMatchObject({ status: "FINISHED", results: expect.arrayContaining([
    { memberId: "p2", place: 3, durationMs: 0, points: 100 / 3 },
  ]) });
});

test("invalid inputs and corrupt snapshots fail closed", () => {
  const { ctx, submit, load } = match();
  for (const word of ["   ", "a".repeat(81), "a\0b", "a\nb"]) expect(() => submit("p0", word)).toThrow();
  expect(() => words.start(ctx, { hiddenRecipients: "true" })).toThrow();
  const { state } = words.start(ctx, settings);
  expect(() => words.load({ ...state, cycle: [null, null, null] }, 1)).toThrow();
  expect(() => load().act(ctx, { memberId: "p0", name: "words.guess", input: {} })).toThrow();
});
