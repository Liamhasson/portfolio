// src/app/lab/sand/work-index.test.tsx
import { act, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: React.ComponentProps<"a">) => <a href={href} {...rest}>{children}</a> }));

import { WorkIndex, type WorkIndexHandle } from "./work-index";

test("past the last project, About peeks in: the pull to its page (spec 2026-10-12 §2), in both layouts", () => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
  render(<WorkIndex bind={() => {}} end={500} />);
  const links = screen.getAllByLabelText("Next: About");   // (by label: role queries fail in the index's container-unit styles under jsdom)
  expect(links).toHaveLength(2);
  for (const l of links) expect(l).toHaveAttribute("href", "/about");
  expect(links[0]).toHaveTextContent("Keep scrolling");   // (Liam, 2026-10-12)
});

test("the nav's dark glass is on only while the cards are the page, and never left behind (Liam, 2026-12-26)", () => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
  let ix!: WorkIndexHandle;
  const { unmount } = render(<WorkIndex bind={(h) => { ix = h; }} end={500} />);
  const glass = () => document.documentElement.dataset.navGlass !== undefined;
  expect(glass()).toBe(false);
  act(() => ix.interactive("wide"));
  expect(glass()).toBe(true);
  act(() => ix.interactive("none"));
  expect(glass()).toBe(false);
  act(() => ix.interactive("list"));
  expect(glass()).toBe(true);
  unmount();
  expect(glass()).toBe(false);
});
