export type Architecture = "x86_64" | "aarch64";
export type Format = "deb" | "rpm" | "pacman";

export type Package = {
  format: Format;
  architecture: Architecture;
  released: string;
  published: (version: string) => string;
};

export const DEBIAN_NAMES: Record<Architecture, string> = { x86_64: "amd64", aarch64: "arm64" };
export const ARCHITECTURES: readonly Architecture[] = ["x86_64", "aarch64"];
export const POOL = "pool/main/p/playdqmj1";
export const SCOOP_MANIFEST = "playdqmj1.json";

export const PACKAGES: readonly Package[] = ARCHITECTURES.flatMap((architecture) => {
  const debian = DEBIAN_NAMES[architecture];
  return [
    {
      format: "deb" as const,
      architecture,
      released: `playdqmj1_${debian}.deb`,
      published: (version: string) => `debian/${POOL}/playdqmj1_${version}-1_${debian}.deb`,
    },
    {
      format: "rpm" as const,
      architecture,
      released: `playdqmj1.${architecture}.rpm`,
      published: (version: string) => `rpm/${architecture}/playdqmj1-${version}-1.${architecture}.rpm`,
    },
    {
      format: "pacman" as const,
      architecture,
      released: `playdqmj1-${architecture}.pkg.tar.zst`,
      published: (version: string) => `arch/${architecture}/playdqmj1-${version}-1-${architecture}.pkg.tar.zst`,
    },
  ];
});

export function admittedFiles(version: string, attached: readonly string[]): string[] {
  const missing = PACKAGES.filter(({ released }) => !attached.includes(released));
  if (missing.length > 0) throw new Error(`${version} has no ${missing.map(({ released }) => released).join(", ")}`);
  const packages = PACKAGES.map(({ released }) => released);
  return attached.includes(SCOOP_MANIFEST) ? [...packages, SCOOP_MANIFEST] : packages;
}
