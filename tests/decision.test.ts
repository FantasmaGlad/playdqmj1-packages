import assert from "node:assert/strict";
import { test } from "node:test";
import { isRenewal, type Request, reasonToPublish } from "../src/release/decision.ts";
import type { Release } from "../src/release/releases.ts";
import { parseLifetime, parseVersions } from "../src/release/served.ts";

const DAY = 86_400;
const NOW = 1_800_000_000;
const release = (version: string): Release => ({ version, published: NOW - DAY, files: [] });
const served = (days: number, ...versions: string[]) => ({ versions, lifetime: { signed: NOW + (days - 45) * DAY, validUntil: NOW + days * DAY } });
const request = (change: Partial<Request>): Request => ({
  event: "schedule",
  requested: "",
  releases: [release("0.1.2"), release("0.1.1")],
  served: served(44, "0.1.2", "0.1.1"),
  policy: { keep: 3, withdrawn: [], validDays: 45, renewDays: 38 },
  now: NOW,
  ...change,
});
const reason = (change: Partial<Request>): string | undefined => reasonToPublish(request(change));

test("nothing is published while the served index is right and fresh", () => {
  assert.equal(reason({}), undefined);
  assert.equal(reason({ served: served(38, "0.1.2", "0.1.1") }), undefined);
  assert.equal(reason({ event: "workflow_dispatch" }), undefined);
});

test("a push, a new version, a missing index or an old signature publishes", () => {
  assert.match(reason({ event: "push" }) ?? "", /the repository changed/);
  assert.match(reason({ served: served(44, "0.1.1") }) ?? "", /0\.1\.1 served, 0\.1\.2, 0\.1\.1 wanted/);
  assert.match(reason({ served: "none" }) ?? "", /no index is served/);
  assert.match(reason({ served: { versions: ["0.1.2", "0.1.1"], lifetime: undefined } }) ?? "", /dates .* cannot be read/);
  assert.match(reason({ served: served(37, "0.1.2", "0.1.1") }) ?? "", /37 days left/);
  assert.match(reason({ served: served(-3, "0.1.2", "0.1.1") }) ?? "", /-3 days left/);
});

test("an older version than the served one is published by name or by withdrawal only", () => {
  const ahead = served(44, "0.1.3", "0.1.2", "0.1.1");
  assert.throws(() => reason({ served: ahead }), /0\.1\.3 is served and newer than 0\.1\.2: name v0\.1\.2/);
  assert.throws(() => reason({ served: ahead, event: "push" }), /0\.1\.3 is served/);
  assert.match(reason({ served: ahead, requested: "v0.1.2" }) ?? "", /asked for by hand/);
  const policy = { keep: 3, withdrawn: ["0.1.3"], validDays: 45, renewDays: 38 };
  assert.match(reason({ served: ahead, policy }) ?? "", /wanted/);
});

test("a renewal changes no version, no page and answers no request", () => {
  assert.equal(isRenewal(request({ served: served(37, "0.1.2", "0.1.1") })), true);
  for (const change of [{ event: "push" }, { requested: "v0.1.2" }, { served: served(37, "0.1.1") }, { served: "none" }, { served: "unreadable" }] as const) {
    assert.equal(isRenewal(request(change)), false, JSON.stringify(change));
  }
});

test("an index dated in the future or valid for too long is signed again", () => {
  const versions = ["0.1.2", "0.1.1"];
  for (const [signed, days] of [[NOW + 1, 44], [NOW, 46], [NOW + 30 * DAY, 75], [NOW, 25_000]] as const) {
    const lifetime = { signed, validUntil: NOW + days * DAY };
    assert.match(reason({ served: { versions, lifetime } }) ?? "", /dated beyond its limits/, `${signed} ${days}`);
  }
});

test("nothing is published by itself while the served versions cannot be read", () => {
  for (const event of ["schedule", "push", "workflow_dispatch"]) {
    assert.throws(() => reason({ served: "unreadable", event }), /cannot be read: name v0\.1\.2/);
  }
  assert.match(reason({ served: "unreadable", requested: "v0.1.2" }) ?? "", /asked for by hand/);
  const ahead = { versions: ["0.1.3"], lifetime: undefined };
  assert.throws(() => reason({ served: ahead }), /0\.1\.3 is served/);
});

test("a version asked for by hand must be the newest one to serve", () => {
  assert.match(reason({ requested: "v0.1.2" }) ?? "", /v0\.1\.2 was asked for/);
  for (const requested of ["v0.1.1", "0.1.2", "v9.9.9", "$(id)"]) assert.throws(() => reason({ requested }), /is asked for/);
});

test("the served index gives its dates and its versions", () => {
  const index = "Date: Wed, 23 Dec 2026 19:40:11 UTC\nValid-Until: Sat, 06 Feb 2027 19:40:11 UTC\n";
  const packages = "Package: playdqmj1\nVersion: 0.1.1-1\n\nPackage: playdqmj1\nVersion: 0.10.0-1\n";
  assert.deepEqual(parseLifetime(index), { signed: 1_798_054_811, validUntil: 1_801_942_811 });
  assert.deepEqual(parseVersions(packages), ["0.10.0", "0.1.1"]);
  assert.throws(() => parseVersions(""), /lists no version/);
  for (const version of ["1-1", "0.2.0-2", "0.2.0", ""]) assert.throws(() => parseVersions(`${packages}\nVersion: ${version}\n`), /version/, version);
  assert.throws(() => parseLifetime("Date: today\nValid-Until: Sat, 06 Feb 2027 19:40:11 UTC\n"), /no readable Date/);
  assert.throws(() => parseLifetime("Date: Wed, 23 Dec 2026 19:40:11 UTC\n"), /no readable Valid-Until/);
});
