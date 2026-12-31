import { describe, expect, it } from "vitest";
import { IMPLOSION, between, nextImplosion, type Implosion } from "./hero-implosion";

const chance = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
describe("each change of the hero's sand", () => {
  const rnd = chance(7), all: Implosion[] = []; for (let i = 0; i < 600; i++) all.unshift(nextImplosion(all, rnd));
  it("never starts on the side one of the last three did", () => {
    for (let i = 0; i + 3 < all.length; i++) for (const j of [1, 2, 3]) expect(between(all[i].side, all[i + j].side)).toBeGreaterThan(0.5);
  });
  it("is never the same twice, and starts from everywhere in the long run", () => {
    expect(new Set(all.map((c) => c.seed.join())).size).toBe(all.length);
    expect(new Set(all.map((c) => Math.floor((c.side / (Math.PI * 2)) * 8))).size).toBe(8);
  });
  it("packs smaller than the things are, and never becomes a swirl", () => {
    for (const c of all) { expect(c.core).toBeLessThan(0.2); expect(Math.abs(c.twist)).toBeLessThanOrEqual(IMPLOSION.twist[1]); }
  });
});
