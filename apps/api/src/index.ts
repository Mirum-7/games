import { Elysia } from "elysia";

export const app = new Elysia().get("/api/health", () => ({ status: "ok" }));

if (import.meta.main) {
  app.listen(Number(process.env.PORT ?? 3001));
}
