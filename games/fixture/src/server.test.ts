import { expect, test } from "bun:test";
import { contract, scenario } from "@games/sdk/testing";
import { fixture } from "./server";

contract(fixture, {});

test("fixture runs the same transitions with a controlled clock", () => {
  const ctx = scenario(fixture);
  const initial = fixture.start(ctx, {});
  const loaded = fixture.load(initial.state, 1);
  expect(() => loaded.act(ctx, { memberId: "p0", name: "unknown", input: {} })).toThrow();
  if (initial.status !== "LIVE") throw new Error("Missing live match");
  ctx.now = initial.deadline!;
  expect(loaded.timeout(ctx)).toMatchObject({ roundId: "2", deadline: 120000 });
});
