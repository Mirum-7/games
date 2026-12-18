import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";

const server = /(^|\/)server([/.]|$)/;
const client = /(^|\/)client([/.]|$)/;
const backend = /^(prisma|@prisma|elysia|@elysiajs|@games\/(api|runtime|permissions|persistence))(\/|$)/;
const frontend = /^(@games\/(sdk\/(react|ui)|ui)|react|react-dom)(\/|$)/;
const sdk = /^@games\/sdk(\/(react|ui|server|testing))?$/;

// Check declared names even when a workspace has no dependency link to the game.
const games = new Map<string, Record<string, string>>();
for (const path of new Bun.Glob("games/*/package.json").scanSync()) {
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  games.set(manifest.name, {
    client: join(dirname(path), manifest.exports["./client"]),
    server: join(dirname(path), manifest.exports["./server"]),
  });
}

function allowed(file: string, name: string, target: string, resolved: boolean) {
  const workspace = file.split("/").slice(0, 2).join("/");
  const game = file.startsWith("games/");
  const test = /\.test\.[cm]?[jt]sx?$/.test(file);
  const local = target.startsWith(workspace + "/");

  const packageName = name.split("/").slice(0, 2).join("/");
  const entries = games.get(packageName);
  if (entries) {
    const entry = name.slice(packageName.length + 1);
    if (game || (entry !== "client" && entry !== "server")) return false;
    if (resolved && target !== entries[entry]) return false;
    const root = entry === "client" ? "apps/web/games.tsx" : "apps/api/src/games.ts";
    return test || /\.integration\.[cm]?[jt]sx?$/.test(file) || file === root;
  }
  if (!local && target.startsWith("games/")) return false;

  // Workspace consumers use package exports, never another package's source paths.
  if (name.split("/").includes("node_modules")) return false;
  if (!local && !target.split("/").includes("node_modules")) {
    if (!name.startsWith("@games/") || target.startsWith("apps/")) return false;
  }
  if (game && name.startsWith("@games/") && !sdk.test(name)) return false;
  if (workspace !== "apps/api" && /^(prisma|@prisma)(\/|$)/.test(name)) return false;
  if (game && backend.test(name)) return false;
  // Prisma's server entry is named client.ts.
  if (workspace === "apps/api" && /^apps\/api\/generated\/prisma\/client(\.ts)?$/.test(target)) return true;
  if (test) return true;

  const serverOnly = workspace === "apps/api" || (workspace !== "apps/web" && server.test(file));
  const internal = local ? target : name.startsWith("@games/") ? name : "";
  if (!serverOnly && (backend.test(name) || server.test(internal))) return false;
  const sharedGameCode = (game || workspace === "packages/sdk") && !client.test(file);
  if ((serverOnly || sharedGameCode) && (frontend.test(name) || client.test(internal))) return false;
  return name !== "@games/sdk/testing";
}

export function forbiddenImports(file: string, source: string, options: ts.CompilerOptions = {}) {
  const imports = ts.preProcessFile(source, true, true).importedFiles;
  return imports.filter(({ fileName: name, pos }) => {
    const resolved = ts.resolveModuleName(name, resolve(file), options, ts.sys).resolvedModule;
    const path = resolved?.resolvedFileName ?? resolve(dirname(file), name);
    const target = relative(process.cwd(), path).replaceAll("\\", "/");
    if (file.startsWith("apps/web/") && !target.startsWith("games/")) {
      if (name === "@elysiajs/eden") return false;
      if (name === "@games/api") {
        const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
        return !tree.statements.some(statement => ts.isImportDeclaration(statement) &&
          statement.importClause?.isTypeOnly && statement.moduleSpecifier.getStart(tree) === pos);
      }
    }
    return !allowed(file, name, target, !!resolved);
  }).map(entry => entry.fileName);
}

if (import.meta.main) {
  const configs = new Map<string, ts.CompilerOptions>();
  const sources = new Bun.Glob("{apps,games,packages}/*/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}");
  for (const file of sources.scanSync()) {
    if (/\/(node_modules|dist|out|coverage|storybook-static|generated\/prisma)\//.test(file)) continue;
    const config = ts.findConfigFile(dirname(resolve(file)), ts.sys.fileExists);
    if (config && !configs.has(config)) {
      const parsed = ts.getParsedCommandLineOfConfigFile(config, {}, {
        ...ts.sys,
        onUnRecoverableConfigFileDiagnostic: (error) => { throw new Error(String(error.messageText)); },
      });
      configs.set(config, parsed?.options ?? {});
    }
    const source = await Bun.file(file).text();
    for (const name of forbiddenImports(file, source, config ? configs.get(config) : undefined)) {
      console.error(`${file}: forbidden import "${name}"`);
      process.exitCode = 1;
    }
  }
}
