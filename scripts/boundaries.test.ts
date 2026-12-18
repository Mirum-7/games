import { expect, test } from "bun:test";
import { forbiddenImports } from "./boundaries";

test("web cannot re-export server code or load the database", () => {
  expect(forbiddenImports("apps/web/app/page.tsx", `
    export * from "@games/sdk/server";
    import("@prisma/client");
    import "../../api/node_modules/elysia";
    import type { App } from "../../api/src/app";
    import "@games/ui";
  `)).toEqual(["@games/sdk/server", "@prisma/client", "../../api/node_modules/elysia", "../../api/src/app"]);
});

test("game clients only use local public code and the SDK", () => {
  expect(forbiddenImports("games/words/src/client.tsx", `
    import "@games/sdk/react";
    import "@games/sdk/ui";
    import "./shared";
    import "./server/private";
    import "@games/ui";
    import "@games/sdk/private";
    import "../../other/client";
    import "@games/other";
    import "elysia";
  `)).toEqual(["./server/private", "@games/ui", "@games/sdk/private", "../../other/client", "@games/other", "elysia"]);
});

test("game servers cannot bypass the SDK through aliases or client imports", () => {
  expect(forbiddenImports("games/words/src/server.ts", `
    import "@games/sdk/server";
    import "@games/sdk/ui";
    import "prisma";
    import "private-alias";
  `, { paths: { "private-alias": [process.cwd() + "/scripts/boundaries.ts"] } }))
    .toEqual(["@games/sdk/ui", "prisma", "private-alias"]);
});

test("shared game modules cannot bridge the client and server entries", () => {
  expect(forbiddenImports("games/words/src/shared.ts", `
    import "@games/sdk";
    import "./client";
    import "./server";
  `)).toEqual(["./client", "./server"]);
});

test("only the API imports the generated Prisma client", () => {
  expect(forbiddenImports("apps/api/src/store.ts", 'import "../generated/prisma/client"; import "./client";'))
    .toEqual(["./client"]);
  expect(forbiddenImports("apps/web/app/page.tsx", 'import "../../api/generated/prisma/client";'))
    .toEqual(["../../api/generated/prisma/client"]);
});

test("web uses Eden with type-only API imports", () => {
  expect(forbiddenImports("apps/web/realtime/client.ts", `
    import { treaty } from "@elysiajs/eden";
    import type { app } from "@games/api";
    import { app } from "@games/api";
    export * from "@games/api";
  `)).toEqual(["@games/api", "@games/api"]);
});

test("the base and server SDK cannot re-export client dependencies", () => {
  for (const file of ["packages/sdk/src/index.ts", "packages/sdk/src/server.ts"]) {
    expect(forbiddenImports(file, 'export * from "react"; export * from "./client/ui"; export * from "@games/ui";'))
      .toEqual(["react", "./client/ui", "@games/ui"]);
  }
});

test("only composition roots and tests consume concrete game entries", () => {
  const imports = `
    import "@games/words/client";
    export * from "@games/words/server";
    import("@games/fixture/server");
  `;
  for (const file of ["packages/ui/src/index.tsx", "packages/sdk/src/index.ts", "apps/api/src/matches.ts", "apps/web/app/page.tsx"]) {
    expect(forbiddenImports(file, imports)).toEqual(["@games/words/client", "@games/words/server", "@games/fixture/server"]);
  }
  expect(forbiddenImports("apps/api/src/games.ts", imports)).toEqual(["@games/words/client"]);
  expect(forbiddenImports("apps/web/games.tsx", imports)).toEqual(["@games/words/server", "@games/fixture/server"]);
  expect(forbiddenImports("apps/api/src/matches.integration.ts", 'import "@games/fixture/server";')).toEqual([]);
  expect(forbiddenImports("apps/web/realtime/client.test.ts", 'import "@games/words/client";')).toEqual([]);
  expect(forbiddenImports("games/words/src/server.test.ts", 'import "@games/fixture/server";')).toEqual(["@games/fixture/server"]);
});

test("game source paths and aliases cannot bypass game entry restrictions", () => {
  const paths = { "@games/sdk": [process.cwd() + "/games/words/src/server.ts"] };
  expect(forbiddenImports("apps/api/src/matches.ts", `
    import "../../../games/words/src/server";
    import "@games/sdk";
    import "@games/words/src/server";
  `, { paths })).toEqual(["../../../games/words/src/server", "@games/sdk", "@games/words/src/server"]);
  expect(forbiddenImports("apps/api/src/games.ts", 'import "@games/words/src/server";')).toEqual(["@games/words/src/server"]);
});

test("aliases cannot disguise private code as a client entry or the SDK", () => {
  for (const file of ["games/words/src/server.ts", "apps/api/src/store.ts"]) {
    const paths = { "@games/words/client": [process.cwd() + "/" + file] };
    expect(forbiddenImports("apps/web/games.tsx", 'import "@games/words/client";', { paths })).toEqual(["@games/words/client"]);
  }
  const paths = { "@games/sdk": [process.cwd() + "/games/words/src/server.ts"] };
  expect(forbiddenImports("games/words/src/client.tsx", 'import "@games/sdk";', { paths })).toEqual(["@games/sdk"]);
});
