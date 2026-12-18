import { expect, test } from "bun:test";
import { app } from "./index";

test("health is available under the proxy API prefix only", async () => {
  const response = await app.handle(new Request("http://localhost/api/health"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
  expect((await app.handle(new Request("http://localhost/health"))).status).toBe(404);
});
