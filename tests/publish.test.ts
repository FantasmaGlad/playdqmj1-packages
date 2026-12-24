import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";

function folder(t: TestContext, files: Record<string, string>): string {
  const work = mkdtempSync(join(tmpdir(), "publish-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(work, name)), { recursive: true });
    writeFileSync(join(work, name), content);
  }
  return work;
}

const assemble = (work: string) =>
  spawnSync("bash", ["scripts/assemble.sh", join(work, "pages"), join(work, "tree"), join(work, "site")], { encoding: "utf8" });
const PARTS = { "pages/index.html": "page", "pages/.nojekyll": "", "tree/rpm/x86_64/a.rpm": "a" };

test("the pages and the repositories make one site, hidden files included", (t) => {
  const work = folder(t, PARTS);
  const { status, stdout } = assemble(work);
  assert.equal(status, 0);
  assert.match(stdout, /^\d+ MiB, 800 at most$/m);
  for (const name of ["index.html", ".nojekyll", "rpm/x86_64/a.rpm"]) readFileSync(join(work, "site", name));
});

test("a name held by both parts, or a link, stops the site", (t) => {
  assert.match(assemble(folder(t, { ...PARTS, "tree/index.html": "other" })).stderr, /both parts hold index\.html/);
  const linked = folder(t, PARTS);
  symlinkSync("/etc/hostname", join(linked, "tree/link"));
  assert.match(assemble(linked).stderr, /a link or a special file/);
});

test("a site over 800 MiB stops", (t) => {
  const work = folder(t, PARTS);
  truncateSync(join(work, "tree/rpm/x86_64/a.rpm"), 801 * 1024 * 1024);
  assert.notEqual(assemble(work).status, 0);
});

test("the publication waits for the signed index, ten minutes at most", (t) => {
  const curl = `#!/usr/bin/env bash
echo x >> "$WORK/tries"
while [ "$1" != -o ]; do shift; done
[ "$(wc -l < "$WORK/tries")" -lt "$READY" ] && echo old > "$2" || echo signed > "$2"
`;
  const wait = (ready: number) => {
    const work = folder(t, { "bin/curl": curl, "bin/sleep": "#!/bin/sh\n", InRelease: "signed\n" });
    spawnSync("chmod", ["+x", join(work, "bin/curl"), join(work, "bin/sleep")]);
    const env = { ...process.env, PATH: `${join(work, "bin")}:${process.env["PATH"]}`, WORK: work, READY: String(ready) };
    const { status, stderr } = spawnSync("bash", ["scripts/wait-served.sh", join(work, "InRelease")], { env, encoding: "utf8" });
    return { status, stderr, tries: readFileSync(join(work, "tries"), "utf8").length / 2 };
  };
  assert.deepEqual(wait(3), { status: 0, stderr: "", tries: 3 });
  const late = wait(99);
  assert.deepEqual([late.status, late.tries], [1, 40]);
  assert.match(late.stderr, /is not the signed index after 10 minutes/);
});

test("the changed addresses are given to IndexNow with the key of the site, and nothing without a change", (t) => {
  const work = folder(t, { "bin/curl": '#!/usr/bin/env bash\nwhile [ "$#" -gt 0 ]; do [ "$1" != --json ] || echo "$2" > "$SENT"; shift; done\n' });
  spawnSync("chmod", ["+x", join(work, "bin/curl")]);
  const announce = (input: string) => {
    const env = { ...process.env, PATH: `${join(work, "bin")}:${process.env["PATH"]}`, SENT: join(work, "sent") };
    return spawnSync("bash", ["scripts/announce.sh", "packages.dqmj1.wiki", "public"], { input, env, encoding: "utf8" });
  };
  assert.match(announce("\n").stdout, /no address changed/);
  assert.throws(() => readFileSync(join(work, "sent")));
  assert.equal(announce("https://packages.dqmj1.wiki/ja/\n").status, 0);
  const { host, key, urlList } = JSON.parse(readFileSync(join(work, "sent"), "utf8"));
  assert.deepEqual([host, urlList], ["packages.dqmj1.wiki", ["https://packages.dqmj1.wiki/ja/"]]);
  assert.equal(readFileSync(`public/${key}.txt`, "utf8"), key);
  const publication = readFileSync(".github/workflows/publish.yml", "utf8");
  assert.ok(publication.includes(" scripts/announce.sh packages.dqmj1.wiki public <<< "));
  assert.ok(publication.includes("(scripts/changed-addresses.sh pages/sitemap.xml https://packages.dqmj1.wiki/sitemap.xml)"));
});

test("only the addresses whose day changed are announced", (t) => {
  const url = (path: string, day: string): string => `  <url><loc>https://packages.dqmj1.wiki${path}</loc><lastmod>${day}</lastmod></url>\n`;
  const before = url("/", "2026-12-24") + url("/fr/", "2026-12-24") + url("/gone/", "2026-12-24");
  const work = folder(t, { "before.xml": before, "after.xml": url("/", "2026-12-24") + url("/fr/", "2026-12-25") + url("/ja/", "2026-12-25") });
  const { stdout, status } = spawnSync("bash", ["scripts/changed-addresses.sh", join(work, "after.xml"), `file://${join(work, "before.xml")}`], { encoding: "utf8" });
  assert.equal(status, 0);
  assert.equal(stdout, "https://packages.dqmj1.wiki/fr/\nhttps://packages.dqmj1.wiki/ja/\n");
});

test("a renewal goes on without a system whose mirrors are silent, anything else stops", (t) => {
  const work = folder(t, { "check-system.sh": readFileSync("scripts/try/check-system.sh", "utf8"), "run.sh": '#!/usr/bin/env bash\nexit "$CODE"\n' });
  spawnSync("chmod", ["+x", join(work, "run.sh")]);
  const check = (code: number, renewal: string) => {
    const env = { ...process.env, CODE: String(code), RENEWAL: renewal };
    return spawnSync("bash", [join(work, "check-system.sh"), "trial", "arch"], { env, encoding: "utf8" });
  };
  assert.match(check(75, "true").stdout, /::warning title=arch::no mirror answers/);
  assert.deepEqual([[75, "true"], [75, "false"], [1, "true"], [0, "false"]].map(([code, renewal]) => check(Number(code), String(renewal)).status), [0, 75, 1, 0]);
});
