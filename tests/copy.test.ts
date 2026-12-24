import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const SCRIPT = readFileSync(new URL("../public/copy.js", import.meta.url), "utf8");

type Button = { textContent: string; attributes: Map<string, string>; press: () => Promise<void> };

function open(commands: readonly string[]): { buttons: Button[]; written: string[]; timers: (() => void)[] } {
  const [buttons, written, timers]: [Button[], string[], (() => void)[]] = [[], [], []];
  const createElement = () => {
    const button: Button = { textContent: "", attributes: new Map(), press: async () => {} };
    return Object.assign(button, {
      setAttribute: (name: string, value: string) => button.attributes.set(name, value),
      addEventListener: (_: string, press: () => Promise<void>) => Object.assign(button, { press }),
    });
  };
  const blocks = commands.map((textContent) => ({ querySelector: () => ({ textContent }), append: (button: Button) => buttons.push(button) }));
  runInNewContext(SCRIPT, {
    document: { body: { dataset: { copy: "Copier", copied: "Copié" } }, querySelectorAll: () => blocks, createElement },
    navigator: { clipboard: { writeText: async (text: string) => written.push(text) } },
    setTimeout: (run: (state: string) => void, _: number, state: string) => timers.push(() => run(state)),
  });
  return { buttons, written, timers };
}

test("each copy button names its command, copies all of it and tells when it is done", async () => {
  const { buttons, written, timers } = open(["first\nsecond", "third"]);
  const names = () => buttons.map(({ textContent, attributes }) => [textContent, attributes.get("aria-label")]);
  assert.deepEqual(names(), [["Copier", "Copier: first"], ["Copier", "Copier: third"]]);
  await buttons[0]?.press();
  assert.deepEqual(written, ["first\nsecond"]);
  assert.deepEqual(names()[0], ["Copié", "Copié: first"]);
  timers[0]?.();
  assert.deepEqual(names()[0], ["Copier", "Copier: first"]);
});
