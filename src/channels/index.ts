import type { Release } from "../release/releases.ts";
import { APT } from "./apt.ts";
import type { Channel } from "./channel.ts";
import { DNF } from "./dnf.ts";
import { HOMEBREW } from "./homebrew.ts";
import { PACMAN } from "./pacman.ts";
import { PORTAGE } from "./portage.ts";
import { SCOOP } from "./scoop.ts";
import { ZYPPER } from "./zypper.ts";

export const REPOSITORIES: readonly Channel[] = [APT, DNF, ZYPPER, PACMAN];
export const CHANNELS: readonly Channel[] = [...REPOSITORIES, PORTAGE, HOMEBREW, SCOOP];

export const servedChannels = ({ files }: Release): Channel[] => CHANNELS.filter(({ file }) => file === undefined || files.includes(file));
