import { expect, test } from "bun:test";
import { pairingResponse, pairingUrl } from "./api";

test("pairing secrets stay out of the invitation query and HTTP request target", () => {
  const token = "private+token&123";
  const url = new URL(pairingUrl("https://games.test", "KM3456", token));
  expect(url.pathname + url.search).toBe("/?room=KM3456");
  expect(new URLSearchParams(url.hash.slice(1)).get("pair")).toBe(token);
});

test("pairing requires a matching request and a complete scan", () => {
  const request = { requestId: "active", matchCode: "123456" };
  expect(pairingResponse("pairing.scan", request).matchCode).toBe("123456");
  expect(() => pairingResponse("pairing.status", request, "old")).toThrow();
  expect(() => pairingResponse("pairing.confirm", request, "old")).toThrow();
  expect(() => pairingResponse("pairing.scan", { ...request, matchCode: "123" })).toThrow();
  expect(() => pairingResponse("pairing.start", request)).toThrow();
});
