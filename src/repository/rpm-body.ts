const LEAD = 96;
const MAGIC = "8eade80100000000";
const INTRO = 16;
const ENTRY = 16;

function bodyStart(rpm: Buffer, name: string): number {
  if (rpm.length < LEAD + INTRO || rpm.toString("hex", LEAD, LEAD + 8) !== MAGIC) throw new Error(`${name} has no signature header`);
  const size = INTRO + rpm.readUInt32BE(LEAD + 8) * ENTRY + rpm.readUInt32BE(LEAD + 12);
  const start = LEAD + size + ((8 - (size % 8)) % 8);
  if (start + INTRO > rpm.length || rpm.toString("hex", start, start + 8) !== MAGIC) throw new Error(`${name} has no header after its signature`);
  return start;
}

export function requireSameBody(name: string, released: Buffer, signed: Buffer): void {
  const sameLead = released.subarray(0, LEAD).equals(signed.subarray(0, LEAD));
  if (!sameLead || !released.subarray(bodyStart(released, name)).equals(signed.subarray(bodyStart(signed, name)))) {
    throw new Error(`${name} differs from the released file outside its signature`);
  }
}
