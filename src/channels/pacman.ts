import { SITE } from "../links.ts";
import { type Channel, withPrevious } from "./channel.ts";

export const PACMAN: Channel = {
  id: "pacman",
  tool: "pacman",
  systems: "Arch Linux",
  icon: "arch",
  architectures: "x86_64",
  steps: (context) => ({
    install: [
      `curl -fsSL ${SITE}/playdqmj1.asc | sudo pacman-key --add -`,
      `sudo pacman-key --lsign-key ${context.fingerprint}`,
      `printf '\\n[playdqmj1]\\nSigLevel = Required\\nServer = ${SITE}/arch/$arch\\n' | sudo tee -a /etc/pacman.conf`,
      "sudo pacman -Syu playdqmj1",
    ],
    update: ["sudo pacman -Syu"],
    ...withPrevious(context, (version) => [`sudo pacman -U ${SITE}/arch/$(uname -m)/playdqmj1-${version}-1-$(uname -m).pkg.tar.zst`]),
    remove: [
      "sudo pacman -R playdqmj1",
      "sudo sed -i '/^\\[playdqmj1\\]$/,/^Server *=/d' /etc/pacman.conf",
      "sudo rm /var/lib/pacman/sync/playdqmj1.*",
      `sudo pacman-key --delete ${context.fingerprint}`,
    ],
  }),
};
