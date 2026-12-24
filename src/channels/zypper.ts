import { SITE } from "../links.ts";
import { type Channel, withPrevious } from "./channel.ts";
import { removeRpmKey } from "./rpm-key.ts";

export const ZYPPER: Channel = {
  id: "zypper",
  tool: "Zypper",
  systems: "openSUSE Leap 16, Tumbleweed",
  icon: "opensuse",
  steps: (context) => ({
    install: [`sudo zypper addrepo --refresh ${SITE}/playdqmj1.repo`, "sudo zypper install playdqmj1"],
    update: ["sudo zypper refresh playdqmj1", "sudo zypper update playdqmj1"],
    ...withPrevious(context, (version) => [`sudo zypper install --oldpackage playdqmj1=${version}`]),
    remove: ["sudo zypper remove playdqmj1", "sudo zypper removerepo playdqmj1", removeRpmKey(context.fingerprint)],
  }),
};
