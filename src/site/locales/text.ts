import type { Step } from "../../channels/channel.ts";

export type Locale = {
  lang: string;
  territory: string;
  name: string;
  missing: string;
  share: { title: string; lines: readonly string[] };
  title: string;
  head: string;
  description: string;
  lead: string;
  progress: readonly [string, string, string];
  version: { current: string; notes: string };
  key: { file: string; fingerprint: string; expires: string; compare: string };
  steps: Record<Step, string>;
  notes: Partial<Record<string, string>>;
  returns: Partial<Record<string, string>>;
  installers: { text: string; link: string };
  copy: readonly [string, string];
  footer: {
    label: string;
    rights: string;
    game: { title: string; play: string; leaderboards: string; replays: string; status: string };
    project: { title: string; about: string; source: string; copy: string; decompilation: string; music: string; packages: string; contribute: string; report: string };
    languages: string;
  };
};
