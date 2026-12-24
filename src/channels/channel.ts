export const STEPS = ["install", "update", "rollback", "remove"] as const;

export type Step = (typeof STEPS)[number];

export type Context = { fingerprint: string; previous: string | undefined };

export type Channel = {
  id: string;
  tool: string;
  systems: string;
  icon: string;
  architectures?: string;
  file?: string;
  steps: (context: Context) => Record<Exclude<Step, "rollback">, readonly string[]> & { rollback?: readonly string[] };
};

export const withPrevious = ({ previous }: Context, commands: (version: string) => readonly string[]) =>
  previous === undefined ? {} : { rollback: commands(previous) };
