import { APT } from "./apt.ts";
import type { Channel } from "./channel.ts";
import { DNF } from "./dnf.ts";
import { PACMAN } from "./pacman.ts";
import { ZYPPER } from "./zypper.ts";

export const REPOSITORIES: readonly Channel[] = [APT, DNF, ZYPPER, PACMAN];
