import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { STEPS } from "../src/channels/channel.ts";
import { CHANNELS, REPOSITORIES } from "../src/channels/index.ts";

const FINGERPRINT = "0123456789ABCDEF0123456789ABCDEF01234567";
const commands = (previous?: string): string[] =>
  CHANNELS.flatMap(({ steps }) => Object.values(steps({ fingerprint: FINGERPRINT, previous })).flat());

test("each channel installs, updates, goes back and removes", () => {
  for (const { id, steps } of REPOSITORIES) {
    assert.deepEqual(Object.keys(steps({ fingerprint: FINGERPRINT, previous: "0.1.0" })).sort(), [...STEPS].sort(), id);
    assert.ok(!("rollback" in steps({ fingerprint: FINGERPRINT, previous: undefined })), id);
  }
});

test("no command answers in the place of the player nor runs a download", () => {
  for (const command of commands("0.1.0")) {
    assert.doesNotMatch(command, /\s(-y|--yes|--assumeyes|--noconfirm|--non-interactive|--nogpgcheck|--no-gpg-checks|--allow-unsigned\S*|--ask=\S*|--no-quarantine)\b/, command);
    assert.doesNotMatch(command, /\|\s*(sudo\s+)?(ba|da|z)?sh\b|\b(iex|irm)\b/i, command);
    assert.doesNotMatch(command, /http:/, command);
  }
});

test("every address of a command is on the site or in a repository of the project", () => {
  for (const command of commands("0.1.0")) {
    for (const [address] of command.matchAll(/https:\/\/\S+/g)) assert.match(address, /^https:\/\/(packages\.dqmj1\.wiki|github\.com\/FantasmaGlad\/playdqmj1-(client|overlay))[/.]/);
  }
});

test("each refusal is tried on each package manager", () => {
  const table = readFileSync(new URL("../scripts/try/refusals.txt", import.meta.url), "utf8").trimEnd().split("\n").map((line) => line.split(" "));
  const everywhere = ["altered-index", "unsigned-index", "altered-package", "missing-package", "stranger", "revoked"];
  for (const { id } of REPOSITORIES) {
    const own = id === "apt" ? ["expired"] : ["unsigned-package"];
    assert.deepEqual(table.filter(([channel]) => channel === id).map(([, name]) => name).sort(), [...everywhere, ...own].sort(), id);
  }
  for (const [channel, name, ...message] of table) assert.ok(message.join(" ").length > 4, `${channel} ${name}`);
});
