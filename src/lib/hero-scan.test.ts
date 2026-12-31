import { expect, test } from "vitest";
import { FLOW, PHONE, front } from "./hero-scan";

test("Scan My SMS tells its story in order, and all of it before the next thing (Liam, 2026-12-30)", () => {
  const { comes, press, opens, scan, blocked, stay, fades, round } = FLOW, all = [0, comes, press, opens, ...scan, blocked, stay, fades, round];
  expect([...all].sort((a, b) => a - b)).toEqual(all);
  expect(press - comes).toBeGreaterThan(0.7);   // (time to see that a message came)
  expect(stay - blocked).toBeGreaterThan(1);    // (and that it was blocked)
});
test("the scan crosses the whole message", () => {
  const [l, , w] = PHONE.message;
  expect(front(FLOW.scan[0])).toBeLessThan(l); expect(front(FLOW.scan[1])).toBeGreaterThan(l + w);
});
