import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

const IMAGE = "localhost/playdqmj1-packages-tools";
const MOST_OUTPUT = 16 * 1024 * 1024;

export function tool(folder: string, command: string, ...parameters: readonly string[]): string {
  const container = ["run", "--rm", "--name", `packages-tools-${randomUUID()}`, "--network", "none"];
  const mount = ["--volume", `${resolve(folder)}:/work`, "--workdir", "/work"];
  return execFileSync("podman", [...container, ...mount, IMAGE, command, ...parameters], { encoding: "utf8", maxBuffer: MOST_OUTPUT, stdio: ["ignore", "pipe", "pipe"] });
}
