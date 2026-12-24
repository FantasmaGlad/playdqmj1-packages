import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { releaseText } from "../src/repository/apt.ts";
import { requireSameBody } from "../src/repository/rpm-body.ts";
import { aptSources } from "../src/setup/apt.ts";
import { rpmRepository } from "../src/setup/rpm.ts";

const LEAD = Buffer.alloc(96, 7);

function header(entries: number, data: number, fill: number): Buffer {
  const start = Buffer.alloc(16);
  start.write("8eade801", "hex");
  start.writeUInt32BE(entries, 8);
  start.writeUInt32BE(data, 12);
  return Buffer.concat([start, Buffer.alloc(entries * 16 + data, fill)]);
}

function rpm(signature: Buffer, body = "content"): Buffer {
  const padding = Buffer.alloc((8 - (signature.length % 8)) % 8);
  return Buffer.concat([LEAD, signature, padding, header(2, 5, 3), Buffer.from(body)]);
}

test("a signed RPM keeps the lead, the header and the content of the released one", () => {
  const released = rpm(header(1, 3, 0));
  for (const signature of [header(4, 300, 9), header(1, 8, 9), header(2, 1, 9)]) requireSameBody("one.rpm", released, rpm(signature));
});

test("any other difference refuses the RPM", () => {
  const released = rpm(header(1, 3, 0));
  const signed = rpm(header(4, 300, 9));
  for (const at of [0, 95, 96 + 16 + 4 * 16 + 300 + 4, signed.length - 1]) {
    const altered = Buffer.from(signed);
    altered.writeUInt8(altered.readUInt8(at) ^ 1, at);
    assert.throws(() => requireSameBody("one.rpm", released, altered), /one\.rpm/, String(at));
  }
  assert.throws(() => requireSameBody("one.rpm", released, Buffer.concat([signed, Buffer.from("x")])), /differs/);
  assert.throws(() => requireSameBody("one.rpm", released, signed.subarray(0, 100)), /no signature header/);
  assert.throws(() => requireSameBody("one.rpm", released, signed.subarray(0, 300)), /no header after/);
});

test("the APT release file gives its dates, its limits and the digest of each list", () => {
  const content = Buffer.from("Package: playdqmj1\n");
  const text = releaseText([{ path: "main/binary-amd64/Packages", content }], { now: 1_798_054_811, validDays: 45 });
  const digest = createHash("sha256").update(content).digest("hex");
  assert.match(text, /^Origin: PlayDQMJ1\n/);
  assert.ok(text.includes("\nDate: Wed, 23 Dec 2026 19:40:11 UTC\nValid-Until: Sat, 06 Feb 2027 19:40:11 UTC\nAcquire-By-Hash: yes\n"));
  assert.ok(text.includes("\nArchitectures: amd64 arm64\nComponents: main\n"));
  assert.ok(text.endsWith(`\nSHA256:\n ${digest}       19 main/binary-amd64/Packages\n`));
});

test("the APT source holds the key, its empty line as a dot", () => {
  const sources = aptSources("-----BEGIN PGP PUBLIC KEY BLOCK-----\n\nabc\n-----END PGP PUBLIC KEY BLOCK-----\n");
  assert.ok(sources.endsWith("\nSigned-By:\n -----BEGIN PGP PUBLIC KEY BLOCK-----\n .\n abc\n -----END PGP PUBLIC KEY BLOCK-----\n"));
  assert.match(sources, /^Types: deb\nURIs: https:\/\/packages\.dqmj1\.wiki\/debian\nSuites: stable\nComponents: main\nArchitectures: amd64 arm64\n/);
});

test("the RPM repository checks the index and the packages, and names nothing that DNF refuses", () => {
  assert.match(rpmRepository, /^gpgcheck=1$/m);
  assert.match(rpmRepository, /^repo_gpgcheck=1$/m);
  assert.match(rpmRepository, /^baseurl=https:\/\/packages\.dqmj1\.wiki\/rpm\/\$basearch$/m);
  assert.doesNotMatch(rpmRepository, /autorefresh/);
});
