import { expect, test } from "bun:test";
import { fixture } from "@games/fixture/server";
import { Registry } from "@games/sdk/server";
import { db } from "./store";
import { app, createApp } from "./index";

test("health is available under the proxy API prefix only", async () => {
  const response = await app.handle(new Request("http://localhost/api/health"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
  expect((await app.handle(new Request("http://localhost/health"))).status).toBe(404);
});

test("session creation requires the configured origin", async () => {
  const request = new Request("https://games.test/api/v1/sessions", { method: "POST" });
  const result = await app.handle(request);
  expect(result.status).toBe(403);
  expect(result.headers.has("set-cookie")).toBeFalse();
});

test("the shelf exposes the registered manifests before joining a room", async () => {
  const origin = "https://games.test";
  const api = createApp(db, origin, undefined, undefined, new Registry([fixture]));
  const post = (from: string) => api.handle(new Request(origin + "/api/v1/catalog", {
    method: "POST", headers: { origin: from },
  }));
  expect((await post("https://other.test")).status).toBe(403);
  const response = await post(origin);
  expect(await response.json()).toEqual({ catalog: [fixture.manifest] });
  expect(response.headers.has("set-cookie")).toBeFalse();
});
