import { type Channel, withPrevious } from "./channel.ts";

const PACKAGE = "games-rpg/playdqmj1-bin";
const KEYWORDS = "/etc/portage/package.accept_keywords/playdqmj1";

export const PORTAGE: Channel = {
  id: "portage",
  tool: "Portage",
  systems: "Gentoo",
  icon: "gentoo",
  steps: (context) => ({
    install: [
      "sudo eselect repository add playdqmj1 git https://github.com/FantasmaGlad/playdqmj1-overlay.git",
      "sudo emaint sync --repo playdqmj1",
      `echo ${PACKAGE} | sudo tee ${KEYWORDS}`,
      `sudo emerge --ask ${PACKAGE}`,
    ],
    update: ["sudo emaint sync --repo playdqmj1", `sudo emerge --ask --update ${PACKAGE}`],
    ...withPrevious(context, (version) => [`sudo emerge --ask =${PACKAGE}-${version}`]),
    remove: [`sudo emerge --ask --depclean ${PACKAGE}`, "sudo eselect repository remove -f playdqmj1", `sudo rm ${KEYWORDS}`],
  }),
};
