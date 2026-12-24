import { DEBIAN_NAMES } from "../release/files.ts";
import { SITE } from "../links.ts";

export function aptSources(key: string): string {
  return [
    "Types: deb",
    `URIs: ${SITE}/debian`,
    "Suites: stable",
    "Components: main",
    `Architectures: ${Object.values(DEBIAN_NAMES).join(" ")}`,
    "Signed-By:",
    ...key.trimEnd().split("\n").map((line) => ` ${line === "" ? "." : line}`),
    "",
  ].join("\n");
}
