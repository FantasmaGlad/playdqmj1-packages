import { CLIENT } from "../links.ts";
import { SCOOP_MANIFEST } from "../release/files.ts";
import { type Channel, withPrevious } from "./channel.ts";

export const SCOOP: Channel = {
  id: "scoop",
  tool: "Scoop",
  systems: "Windows 10+",
  icon: "windows",
  file: SCOOP_MANIFEST,
  steps: (context) => ({
    install: [`scoop install ${CLIENT}/releases/latest/download/${SCOOP_MANIFEST}`],
    update: ["scoop update playdqmj1"],
    ...withPrevious(context, (version) => ["scoop uninstall playdqmj1", `scoop install ${CLIENT}/releases/download/v${version}/${SCOOP_MANIFEST}`]),
    remove: ["scoop uninstall playdqmj1"],
  }),
};
