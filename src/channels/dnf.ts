import { SITE } from "../links.ts";
import { type Channel, withPrevious } from "./channel.ts";
import { removeRpmKey } from "./rpm-key.ts";

const REPOSITORY = "/etc/yum.repos.d/playdqmj1.repo";

export const DNF: Channel = {
  id: "dnf",
  tool: "DNF",
  systems: "Fedora 45+, RHEL 10, AlmaLinux 10",
  icon: "fedora",
  steps: (context) => ({
    install: [`sudo curl -fsSLo ${REPOSITORY} ${SITE}/playdqmj1.repo`, "sudo dnf install playdqmj1"],
    update: ["sudo dnf upgrade --refresh playdqmj1"],
    ...withPrevious(context, (version) => [`sudo dnf downgrade playdqmj1-${version}`]),
    remove: ["sudo dnf remove playdqmj1", `sudo rm ${REPOSITORY}`, removeRpmKey(context.fingerprint)],
  }),
};
