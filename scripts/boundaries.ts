import { dirname, relative, resolve } from "node:path";
import ts from "typescript";

const server = /(^|\/)server([/.]|$)/;
const client = /(^|\/)client([/.]|$)/;
const backend = /^(prisma|@prisma|elysia|@elysiajs|@games\/(api|runtime|permissions|persistence))(\/|$)/;
const frontend = /^(@games\/(sdk\/(react|ui)|ui)|react|react-dom)(\/|$)/;
const sdk = /^@games\/sdk(\/(react|ui|server|testing))?$/;

function allowed(file: string, name: string, target: string) {
  const workspace = file.split("/").slice(0, 2).join("/");
  const game = file.startsWith("games/");
  const test = /\.test\.[cm]?[jt]sx?$/.test(file);
  const local = target.startsWith(workspace + "/");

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
  const internal = name.startsWith("@games/") ? name : local ? target : "";
  if (!serverOnly && (backend.test(name) || server.test(internal))) return false;
  const sharedGameCode = (game || workspace === "packages/sdk") && !client.test(file);
  if ((serverOnly || sharedGameCode) && (frontend.test(name) || client.test(internal))) return false;
  return name !== "@games/sdk/testing";
}

export function forbiddenImports(file: string, source: string, options: ts.CompilerOptions = {}) {
  const imports = ts.preProcessFile(source, true, true).importedFiles;
  return imports.filter(({ fileName: name, pos }) => {
    if (file.startsWith("apps/web/")) {
      if (name === "@elysiajs/eden") return false;
      if (name === "@games/api") {
        const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
        return !tree.statements.some(statement => ts.isImportDeclaration(statement) &&
          statement.importClause?.isTypeOnly && statement.moduleSpecifier.getStart(tree) === pos);
      }
    }
    const resolved = ts.resolveModuleName(name, resolve(file), options, ts.sys).resolvedModule;
    const path = resolved?.resolvedFileName ?? resolve(dirname(file), name);
    const target = relative(process.cwd(), path).replaceAll("\\", "/");
    return !allowed(file, name, target);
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
