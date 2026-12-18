import { expect, test } from "bun:test";
import { validCommitHeader } from "./commit-message";

test("accepts scoped, unscoped and breaking headers independently of the body", () => {
  for (const message of [
    "docs: explain setup",
    "chore(workspace): pin tools\r\n\r\nRefs: GAM-006",
    "feat(api)!: change the response",
    "fix!: drop legacy mode",
  ]) {
    expect(validCommitHeader(message)).toBe(true);
  }
});

test("rejects malformed or empty headers even with a valid-looking body", () => {
  for (const message of [
    "",
    "update files\n\nfix: actual description",
    "fix(): empty scope",
    "fix(web) missing colon",
    "fix:missing space",
    "fix:   ",
  ]) {
    expect(validCommitHeader(message)).toBe(false);
  }
});
