import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { APP_SCREEN, GLASS, PHONE, safeArea } from "./phone-geometry";
import { PhoneMock, phoneMockLayout } from "./phone-mock";

/* The one phone mockup (round 4, Liam: every app video in the same mockup): the 3D phone's own geometry, seen flat, and
   the screen never cropped. */
const num = (p: string) => Number(p.replace("%", ""));

describe("PhoneMock", () => {
  test("safe: an Orbit loop sits in the glass's safe area, the 3D phone's own, at its own shape", () => {
    const L = phoneMockLayout("safe", { width: 780, height: 1688 });
    const s = safeArea(GLASS, APP_SCREEN);
    expect(L.aspect).toBe(`${PHONE.width} / ${PHONE.height}`);
    expect(num(L.screen.left)).toBeCloseTo((s.x / GLASS.width) * 100, 6);
    expect(num(L.screen.top)).toBeCloseTo((s.y / GLASS.height) * 100, 6);
    // the screen's box has the app's shape, so the video is shown whole
    const w = (num(L.screen.width) / 100) * GLASS.width, h = (num(L.screen.height) / 100) * GLASS.height;
    expect(w / h).toBeCloseTo(780 / 1688, 4);
    // below the island
    expect(num(L.screen.top)).toBeGreaterThan(num(L.island.top) + num(L.island.height));
  });

  test("full: a whole phone recording fills the glass, and the glass takes its shape", () => {
    const L = phoneMockLayout("full", { width: 780, height: 1688 });
    expect(L.screen).toEqual({ left: "0%", top: "0%", width: "100%", height: "100%" });
    const gh = (GLASS.width * 1688) / 780;
    expect(L.aspect).toBe(`${PHONE.width} / ${gh + PHONE.height - GLASS.height}`);
  });

  test("full with a status row: the island moves onto the recording's own status row, clear of the glass's top", () => {
    const gh = (GLASS.width * 1688) / 780;
    const L = phoneMockLayout("full", { width: 780, height: 1688 }, 67 / 2778);
    const top = (num(L.island.top) / 100) * gh, h = (num(L.island.height) / 100) * gh, row = (67 / 2778) * gh;
    expect(top + h / 2).toBeCloseTo(Math.max(row, 2.5 + h / 2), 6);
    expect(top).toBeGreaterThanOrEqual(2.5);
    // "duolingo" in the recording's status row (y 20-50 of 1688 at 780 wide) sits under the island
    expect(top).toBeLessThanOrEqual((20 / 1688) * gh);
    expect(top + h).toBeGreaterThanOrEqual((50 / 1688) * gh);
  });

  test("renders the body, glass, screen with its children, and the island over it", () => {
    const { container } = render(<PhoneMock fit="full" screen={{ width: 780, height: 1688 }}><video /></PhoneMock>);
    const pm = container.querySelector(".pm") as HTMLElement;
    expect(pm.dataset.fit).toBe("full");
    expect(pm.querySelector(".pm-glass > .pm-screen > video")).not.toBeNull();
    expect(pm.querySelector(".pm-glass > .pm-island")?.getAttribute("aria-hidden")).toBe("true");
    expect(pm.querySelector(":scope > .pm-keys")?.getAttribute("aria-hidden")).toBe("true");
  });
});
