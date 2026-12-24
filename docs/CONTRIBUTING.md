# Contributing

The rules are those of PlayDQMJ1: [FantasmaGlad/playdqmj1-client, CONTRIBUTING.md](https://github.com/FantasmaGlad/playdqmj1-client/blob/main/docs/CONTRIBUTING.md). Contributions are accepted under the [MIT license](../LICENSE). Vulnerabilities: [SECURITY.md](SECURITY.md).

The checks a pull request must pass here, with [gh](https://cli.github.com) signed in, GnuPG, `jq` and the tools of `ci.yml` installed:

```bash
scripts/check-keys.sh
scripts/check-keys-test.sh
.github/scripts/admit-release-test.sh
.github/scripts/mirror-test.sh
scripts/sign/key-test.sh
pnpm install --frozen-lockfile
pnpm audit
pnpm run typecheck
pnpm run test
git ls-files -z '*.sh' | xargs -0 shellcheck --external-sources
actionlint
zizmor --persona auditor --offline .github
```

## Admission

A file enters the repositories from a published release of playdqmj1-client only. `.github/scripts/fetch-release.sh` downloads it, never from a draft or a prerelease. `.github/scripts/admit-release.sh` refuses it unless all of this holds:

| Check | Requirement |
| :--- | :--- |
| Names | A tag `vX.Y.Z`, numbers of one to five digits; the expected files, none missing, none added |
| Sizes | 64 KiB for `SHA256SUMS`, 64 MiB for any other file |
| Signature | `SHA256SUMS.asc` made by the release key `7AF3 AFFC F710 2D5D 244F 1D6F 73F4 573A 6E27 8260`, neither expired nor revoked |
| Checksums | One line per file in `SHA256SUMS`, and the same digest, before and after the check of the origin |
| Origin | An attestation of `release.yml` of playdqmj1-client at this tag, run on a machine of GitHub |

## Policy

`packages.json` holds the choices:

| Entry | Meaning |
| :--- | :--- |
| `keep` | Number of versions served, newest first |
| `withdrawn` | Versions that are no longer served |
| `validDays` | Days during which APT accepts a signed index |
| `renewDays` | An index with fewer days left is signed again |

`.github/scripts/decide.sh` compares the served index with the published releases, among the hundred latest whose tag is `vX.Y.Z`. It publishes again when the versions differ, when the index is dated beyond its limits or close to its end, and when it cannot be read.

An older version than the served one never comes back by itself: the newer one is withdrawn in `packages.json`, or the older one is named by hand. The same holds while the served versions cannot be read. An address that answers 404 is a site without an index yet.

## Repositories

`src/repository/build.ts` copies the admitted packages under names that hold their version, and writes `playdqmj1.sources` and `playdqmj1.repo`. `src/repository/index.ts` compares each package with the released one, then writes the indexes with the tools of `containers/tools.Containerfile`.

| Format | Package | Index |
| :--- | :--- | :--- |
| APT | Bytes of the release | `Release` valid for `validDays`, signed in `InRelease` and `Release.gpg` |
| RPM | Signed; the lead, the header and the content of the release | `repomd.xml`, signed beside it |
| pacman | Bytes of the release, signed beside it | Databases of the newest version, signed beside them |

## Signature

`scripts/sign/` is the only code that runs beside the key. It reads the secret `PACKAGES_SIGNING_KEY`, which holds one signing subkey, and refuses it when the primary key comes with it, when it is not a part of the published key, or when the subkey is revoked or expired.

`public/playdqmj1.asc` holds the published key `A27F A0A4 DAA2 F603 4655 E4AA 0C99 988C 5166 3D2D`. Two subkeys are published together, one in use and one kept offline. A machine that knows the key accepts both.

Every signature is dated from the release, or from the subkey when it is younger, and Ed25519 is deterministic: two builds give the same bytes, and a renewal changes the three release files of APT only.

## Page

`src/site/` writes one page per language from `src/channels/`, the published key and the served releases. A channel that needs a file, such as the Scoop manifest, is shown once the newest served version holds it. A page says the same thing in every language: a change of one carries the others.

`pnpm run share` draws the images of `public/share/` from the texts of `src/site/locales/`. The files of `scripts/share/` are the same in each repository that has a site. Its font, under its own [license](../scripts/share/OFL.txt), holds the letters in use: `subset.py` adds one.

## Publication

`publish.yml` runs on each push to `main`, every six hours and by hand, never on a pull request. It stops after `decide` when nothing changes.

| Job | Work |
| :--- | :--- |
| `decide` | Compares the served index with the published releases |
| `admit` | Downloads and admits the releases to serve |
| `site`, `build` | Write the pages, give each package its address |
| `sign-packages` | Signs the RPM packages |
| `index` | Admits the releases again, compares the packages with them, writes the indexes twice |
| `sign-indexes` | Signs the indexes and the pacman packages |
| `assemble` | Checks every signature and digest, joins the pages, 800 MiB at most |
| `check` | Runs the trials on the signed repositories |
| `publish`, `verify` | Publish, wait for the signed index, read the whole site, again while an edge holds an older page |
| `announce`, `prune` | Tell the search engines, keep three deployments |

A run that fails before `publish` changes nothing. `verify` comes after it: its failure tells that what is served is wrong and takes nothing back. The schedule compares versions and dates only, so a failed push is started again by hand, with its own run. The same goes for a run that waits, which GitHub cancels when a newer one comes. A renewal, which changes the dates of the index and no version, begins 38 days before its end and goes on without the systems whose mirrors do not answer.

A run by hand with a tag publishes it whatever is served. The first publication needs it as long as the address of the site does not answer.

`scripts/check-published.sh` reads the served site: its pages and headers against the repository, its packages against the releases, its indexes against the published key. `watch.yml` runs it each Monday, requires 30 days before the end of the APT index and 60 before the end of a key, and installs the client with Scoop.

## Trials

`src/channels/` holds the commands of the page. What CI runs of them:

| Channel | Where | What |
| :--- | :--- | :--- |
| APT, DNF, Zypper, pacman | `ci.yml`, `publish.yml` | Every command, as the page shows it |
| Scoop | `watch.yml`, each Monday | The commands of the page, except the return to an older version |
| Homebrew | `ci.yml` of `homebrew-playdqmj1` | Its own commands on a local tap: installation, update, removal |
| Portage | `ci.yml` of `playdqmj1-overlay` | Its own commands on a local copy, without a question: installation, update, removal |

The trials of the four repositories need `podman`, and the network to build the images:

```bash
RELEASES=$(.github/scripts/decide.sh --new-site \
  | sed -n 's/^releases=//p')
export RELEASES
.github/scripts/admit-versions.sh admitted
scripts/try/trial.sh admitted trial
scripts/try/run.sh trial debian-13
```

Each image is named by its digest and comes from the mirrors of `containers/registries.conf`, then from `docker.io`; `mirrors.sh` finds them all without `docker.io`. A command that meets an outage of a mirror, named in its output, is tried three times, then stops with the code 75. A refusal or a difference is never tried again.

`trial.sh` creates its keys, an older version and one site for each case. `run.sh` installs, updates, changes the subkey, goes back, removes, then checks that nothing is left. It also requires the refusals of `scripts/try/refusals.txt`, each on its message. Zypper accepts a package without a signature under a signed index, whose digests cover it.

| Variable | Effect |
| :--- | :--- |
| `ARCHITECTURE=aarch64` | Runs the system on the other architecture |
| `ONLINE=1` | Takes the libraries from the distribution, installation only |
