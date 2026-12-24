import { SITE } from "../links.ts";

export const rpmRepository = [
  "[playdqmj1]",
  "name=PlayDQMJ1",
  `baseurl=${SITE}/rpm/$basearch`,
  "enabled=1",
  "gpgcheck=1",
  "repo_gpgcheck=1",
  "metadata_expire=6h",
  `gpgkey=${SITE}/playdqmj1.asc`,
  "",
].join("\n");
