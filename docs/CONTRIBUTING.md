# Contributing

The rules are those of PlayDQMJ1: [FantasmaGlad/playdqmj1-client, CONTRIBUTING.md](https://github.com/FantasmaGlad/playdqmj1-client/blob/main/docs/CONTRIBUTING.md). Contributions are accepted under the [MIT license](../LICENSE). Vulnerabilities: [SECURITY.md](SECURITY.md).

The checks a pull request must pass here, with [gh](https://cli.github.com) signed in, GnuPG, `jq` and the tools of `ci.yml` installed:

```bash
scripts/check-keys.sh
scripts/check-keys-test.sh
.github/scripts/admit-release-test.sh
.github/scripts/mirror-test.sh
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
