import type { Locale } from "./text.ts";

export const EN: Locale = {
  lang: "en",
  territory: "en_US",
  name: "English",
  missing: "This page does not exist.",
  share: { title: "PlayDQMJ1 packages", lines: ["Linux, macOS, Windows", "Installed once, updated by your system"] },
  title: "PlayDQMJ1 packages",
  head: "PlayDQMJ1 packages for Linux, macOS and Windows",
  description:
    "Install the PlayDQMJ1 viewer with APT, DNF, Zypper, pacman, Portage, Homebrew or Scoop, and keep it up to date. No battle can be played yet.",
  lead: "Install PlayDQMJ1 once. Your system then updates it with the rest.",
  progress: [
    "Works: opening your ROM, viewing its models, playing its music, changing the settings.",
    "Not yet: battles, exploration, saves.",
    "Planned: battles, the solo game, online matches, replays.",
  ],
  version: { current: "Version", notes: "changes" },
  key: {
    file: "Signing key:",
    fingerprint: "fingerprint",
    expires: "expires",
    compare: "DNF and Zypper show this fingerprint before the first installation. Accept the key only if it is the same.",
  },
  steps: { install: "Install", update: "Update", rollback: "Go back", remove: "Remove" },
  notes: {
    homebrew:
      "The application carries no Apple signature: macOS refuses the first launch of each version. Open it once, close the message, then choose Open Anyway in System Settings, Privacy & Security.",
    portage: "The first command needs app-eselect/eselect-repository.",
    scoop: "The settings stay in %APPDATA%\\PlayDQMJ1 after the removal.",
  },
  returns: {
    scoop: "A version you went back to stays as it is: remove it and install again to get the updates.",
  },
  installers: { text: "Without a package manager:", link: "installers and archives of each version" },
  copy: ["Copy", "Copied"],
  footer: {
    label: "Site map",
    rights:
      "Unofficial fan project, not affiliated with SQUARE ENIX. All rights to Dragon Quest Monsters Joker and its music belong to ARMOR PROJECT, BIRD STUDIO, SQUARE ENIX and SUGIYAMA KOBO.",
    game: { title: "Game", play: "Open the viewer", leaderboards: "Leaderboards", replays: "Replays", status: "Server status" },
    project: {
      title: "Project",
      about: "About the project",
      source: "Source code",
      copy: "Backup copy on Codeberg",
      decompilation: "Decompilation",
      music: "Music editor",
      packages: "Packages",
      contribute: "Contribute",
      report: "Report a vulnerability",
    },
    languages: "Languages",
  },
};
