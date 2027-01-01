import type { Locale } from "./text.ts";

export const FR: Locale = {
  lang: "fr",
  territory: "fr_FR",
  name: "Français",
  missing: "Cette page n’existe pas.",
  share: { title: "Paquets de PlayDQMJ1", lines: ["Linux, macOS, Windows", "Installé une fois, mis à jour par votre système"] },
  title: "Paquets de PlayDQMJ1",
  head: "Paquets de PlayDQMJ1 pour Linux, macOS et Windows",
  description:
    "Installez la visionneuse PlayDQMJ1 avec APT, DNF, Zypper, pacman, Portage, Homebrew ou Scoop, et tenez-la à jour. Aucun combat n’est encore jouable.",
  lead: "Installez PlayDQMJ1 une fois. Votre système le met ensuite à jour avec le reste.",
  progress: [
    "Fonctionne : ouvrir votre ROM, voir les modèles, écouter la musique, changer les réglages.",
    "Pas encore : combats, exploration, sauvegardes.",
    "Prévu : combats, jeu en solo, matchs en ligne, rediffusions.",
  ],
  version: { current: "Version", notes: "changements" },
  key: {
    file: "Clé de signature :",
    fingerprint: "empreinte",
    expires: "expire le",
    compare: "DNF et Zypper montrent cette empreinte avant la première installation. N’acceptez la clé que si elle est identique.",
  },
  steps: { install: "Installer", update: "Mettre à jour", rollback: "Revenir en arrière", remove: "Retirer" },
  notes: {
    homebrew:
      "L’application n’est pas signée par Apple : macOS refuse le premier lancement de chaque version. Ouvrez-la une fois, fermez le message, puis choisissez « Ouvrir quand même » dans Réglages Système, Confidentialité et sécurité.",
    portage: "La première commande demande app-eselect/eselect-repository.",
    scoop: "Les réglages restent dans %APPDATA%\\PlayDQMJ1 après le retrait.",
  },
  returns: {
    scoop: "Une version à laquelle vous êtes revenu reste telle quelle : retirez-la et réinstallez pour recevoir les mises à jour.",
  },
  installers: { text: "Sans gestionnaire de paquets :", link: "installateurs et archives de chaque version" },
  copy: ["Copier", "Copié"],
  footer: {
    label: "Plan du site",
    rights:
      "Projet de fans non officiel, sans lien avec SQUARE ENIX. Tous les droits sur Dragon Quest Monsters Joker et sa musique appartiennent à ARMOR PROJECT, BIRD STUDIO, SQUARE ENIX et SUGIYAMA KOBO.",
    game: { title: "Jeu", play: "Ouvrir la visionneuse", leaderboards: "Classements", replays: "Rediffusions", status: "État du serveur" },
    project: {
      title: "Projet",
      about: "À propos du projet",
      source: "Code source",
      copy: "Copie de secours sur Codeberg",
      decompilation: "Décompilation",
      music: "Éditeur de musique",
      packages: "Paquets",
      contribute: "Contribuer",
      report: "Signaler une faille",
    },
    languages: "Langues",
  },
};
