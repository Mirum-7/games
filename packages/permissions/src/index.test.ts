import { expect, test } from "bun:test";
import { can, type Actor } from "./index";

const phone: Actor = {
  host: true,
  mode: "PLAYER",
  seated: true,
  participant: true,
  eligible: true,
};

const actions = ["pair", "manage", "ready", "claim", "private", "vote", "unknown"];

function grants(actor: Actor) {
  return actions.filter((action) => can(actor, action));
}

test("a host display stays public even when its linked phone can vote", () => {
  const display: Actor = { ...phone, mode: "DISPLAY" };
  expect(grants(display)).toEqual(["pair", "manage"]);
  expect(grants({ ...display, host: false })).toEqual([]);
  expect(grants(phone)).toEqual(["manage", "ready", "private", "vote"]);
});

test("only seated non-host players may claim control", () => {
  const guest = { ...phone, host: false };
  expect(grants(guest)).toEqual(["ready", "claim", "private", "vote"]);
  expect(grants({ ...guest, seated: false })).toEqual([]);
  expect(grants({ ...phone, seated: false })).toEqual(["manage"]);
});

test("a waiting player cannot see private data or vote, and voting requires eligibility", () => {
  expect(grants({ ...phone, participant: false })).toEqual(["manage", "ready"]);
  expect(grants({ ...phone, eligible: false })).toEqual(["manage", "ready", "private"]);
});
