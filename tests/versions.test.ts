import assert from "node:assert/strict";
import { test } from "node:test";
import { compareVersions, newestFirst, parseVersion, versionOfTag } from "../src/release/versions.ts";

test("a version is three numbers of one to five digits", () => {
  for (const version of ["0.1.1", "0.0.0", "12345.0.99999"]) assert.equal(parseVersion(version), version);
  for (const text of ["", "1.2", "1.2.3.4", "01.2.3", "1.2.3-rc.1", "123456.0.0", "1.2.3\n", " 1.2.3", "v1.2.3"]) {
    assert.throws(() => parseVersion(text), /is not a version/, JSON.stringify(text));
  }
});

test("a tag is a version after the letter v", () => {
  assert.equal(versionOfTag("v0.1.1"), "0.1.1");
  assert.throws(() => versionOfTag("0.1.1"), /does not start with v/);
  assert.throws(() => versionOfTag("vv0.1.1"), /is not a version/);
});

test("versions are ordered by their numbers", () => {
  assert.equal(compareVersions("0.1.1", "0.1.1"), 0);
  assert.deepEqual(["0.9.0", "0.10.0", "1.0.0", "0.10.12", "0.10.2"].sort(newestFirst), ["1.0.0", "0.10.12", "0.10.2", "0.10.0", "0.9.0"]);
});
