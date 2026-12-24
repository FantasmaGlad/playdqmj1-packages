import type { Channel } from "./channel.ts";

const CASK = "fantasmaglad/playdqmj1/playdqmj1";

export const HOMEBREW: Channel = {
  id: "homebrew",
  tool: "Homebrew",
  systems: "macOS 14.2+",
  icon: "homebrew",
  steps: () => ({
    install: [`brew install --cask ${CASK}`],
    update: [`brew upgrade --cask ${CASK}`],
    remove: [`brew uninstall --cask ${CASK}`, "brew untap fantasmaglad/playdqmj1"],
  }),
};
