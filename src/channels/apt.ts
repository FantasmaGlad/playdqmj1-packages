import { SITE } from "../links.ts";
import { type Channel, withPrevious } from "./channel.ts";

const SOURCES = "/etc/apt/sources.list.d/playdqmj1.sources";

export const APT: Channel = {
  id: "apt",
  tool: "APT",
  systems: "Debian 12+, Ubuntu 24.04+",
  icon: "debian",
  steps: (context) => ({
    install: [`sudo wget -nv -O ${SOURCES} ${SITE}/playdqmj1.sources`, "sudo apt update", "sudo apt install playdqmj1"],
    update: ["sudo apt update", "sudo apt upgrade"],
    ...withPrevious(context, (version) => [`sudo apt install playdqmj1=${version}-1`]),
    remove: ["sudo apt remove playdqmj1", `sudo rm ${SOURCES}`, "sudo apt update"],
  }),
};
