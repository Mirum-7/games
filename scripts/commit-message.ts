export function validCommitHeader(message: string): boolean {
  const header = message.split(/\r?\n/, 1)[0] ?? "";
  return /^[a-z]+(?:\([^()\s]+\))?!?: \S/.test(header);
}

if (import.meta.main) {
  const path = Bun.argv[2];
  if (!path || !validCommitHeader(await Bun.file(path).text())) {
    console.error("Expected a Conventional Commit header, e.g. feat(rooms): support guest entry");
    process.exitCode = 1;
  }
}
