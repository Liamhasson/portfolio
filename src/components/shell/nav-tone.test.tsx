import { act, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useNavTone } from "./nav-tone";

/** The nav follows the page's own ground only: a button, a card or a film passing under it never recolours it
    (Liam, 2026-12-23: Orbit's orange "Hear Orbit" button turned the bar orange for a moment). */
const Nav = () => { const ref = useRef<HTMLElement>(null); useNavTone(ref, "/orbit"); return <nav ref={ref} data-nav-chrome="" />; };

const block = (color: string, width: number, parent: Element = document.body) => {
  const el = parent.appendChild(document.createElement("div"));
  el.style.backgroundColor = color;
  el.getBoundingClientRect = () => ({ left: 0, top: 0, right: width, bottom: 100, width, height: 100, x: 0, y: 0, toJSON() {} });
  return el;
};
let under: Element[] = [];
const ground = () => document.documentElement.style.getPropertyValue("--nav-ground");
const scroll = async () => { await act(async () => { dispatchEvent(new Event("scroll")); await new Promise((r) => setTimeout(r, 40)); }); };

beforeEach(() => {
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1440);
  document.elementsFromPoint = () => under;
});
afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ""; });

test("a button or a card under the nav never changes it", async () => {
  const section = block("rgb(30, 13, 6)", 1440);
  under = [section];
  render(<Nav />);
  await scroll();
  expect(ground()).toBe("30 13 6");
  expect(document.documentElement.dataset.navTone).toBe("dark");
  under = [block("rgb(255, 138, 76)", 145, section), section];
  await scroll();
  expect(ground()).toBe("30 13 6");
  under = [block("rgb(248, 248, 246)", 1296, section), section];
  await scroll();
  expect(ground()).toBe("30 13 6");
  expect(document.documentElement.dataset.navTone).toBe("dark");
});

test("a new chapter, as wide as the page, does", async () => {
  under = [block("rgb(30, 13, 6)", 1440)];
  render(<Nav />);
  await scroll();
  under = [block("rgb(248, 248, 246)", 1440)];
  await scroll();
  expect(ground()).toBe("248 248 246");
  expect(document.documentElement.dataset.navTone).toBe("light");
});

test("the next study's card, a link as wide as a phone, doesn't", async () => {
  const section = block("rgb(10, 9, 8)", 1440);
  under = [section];
  render(<Nav />);
  await scroll();
  const link = document.body.appendChild(document.createElement("a"));
  under = [block("rgb(6, 18, 42)", 1440, link), section];
  await scroll();
  expect(ground()).toBe("10 9 8");
});
