import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test, type TestContext } from "node:test";
import { CHANNELS } from "../src/channels/index.ts";
import { readKey } from "../src/site/key.ts";
import { renderMissing } from "../src/site/missing.ts";
import { FACTS } from "./pages.ts";

const KEY = "public/playdqmj1.asc";
const filesOf = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)))
    .sort();

function built(t: TestContext, releases: unknown = FACTS.releases) {
  const work = mkdtempSync(join(tmpdir(), "site-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  writeFileSync(join(work, "releases.json"), JSON.stringify(releases));
  const site = join(work, "site");
  const parameters = ["src/site/build.ts", KEY, join(work, "releases.json"), site];
  return { site, parameters, read: (name: string): string => readFileSync(join(site, name), "utf8") };
}

test("the built folder holds the three pages, the public files, the icons and nothing else", (t) => {
  const { site, parameters, read } = built(t);
  execFileSync(process.execPath, parameters);
  const written = ["404.html", "fr/index.html", "index.html", "ja/index.html", "robots.txt", "sitemap.xml"];
  const icons = CHANNELS.map(({ icon }) => `icons/${icon}.svg`);
  assert.deepEqual(filesOf(site), [...filesOf("public"), ...written, ...icons].sort());
  assert.equal(read("CNAME"), "packages.dqmj1.wiki\n");
  assert.equal(read("404.html"), renderMissing());
  for (const page of ["index.html", "fr/index.html", "ja/index.html"]) {
    for (const fact of ["A27F A0A4 DAA2 F603 4655 E4AA 0C99 988C 5166 3D2D</code>", " 2031-12-23</p>"]) assert.ok(read(page).includes(fact), `${page} ${fact}`);
  }
  assert.match(read("sitemap.xml"), /<lastmod>2027-01-15<\/lastmod>/);
});

test("a page without a release is not built", (t) => {
  const { parameters } = built(t, []);
  assert.notEqual(spawnSync(process.execPath, parameters).status, 0);
});

test("the key is read as gpg reads it", () => {
  const { fingerprint, identity, algorithms, expires } = readKey(readFileSync(KEY, "utf8"));
  assert.equal(fingerprint, "A27F A0A4 DAA2 F603 4655 E4AA 0C99 988C 5166 3D2D");
  assert.equal(identity, "PlayDQMJ1 Packages <193235053+FantasmaGlad@users.noreply.github.com>");
  assert.deepEqual([algorithms, expires], [["Ed25519", "Ed25519", "Ed25519"], "2031-12-23"]);
  assert.throws(() => readKey("-----BEGIN PGP PUBLIC KEY BLOCK-----\n\n=AAAA\n"));
});

test("the site answers for the search engines and for security reports", () => {
  const keys = filesOf("public").filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
  assert.equal(keys.length, 1);
  assert.equal(`${readFileSync(join("public", keys[0] ?? ""), "utf8")}.txt`, keys[0]);
  assert.match(readFileSync("public/.well-known/security.txt", "utf8"), /^Canonical: https:\/\/packages\.dqmj1\.wiki\/\.well-known\/security\.txt$/m);
});
