import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: React.ComponentProps<"a">) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/font/google", () => ({ Caveat: () => ({ className: "caveat", style: { fontFamily: "Caveat" } }), Nothing_You_Could_Do: () => ({ className: "nycd", style: { fontFamily: "Nothing You Could Do" } }) }));

import { SandLab } from "./sand-lab";

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as never;
  HTMLCanvasElement.prototype.getContext = (() => null) as never;   // (no WebGL: some company laptops, virtual machines)
});

test("without WebGL the home page still has the copy and every project, under a working Projects anchor (pre-launch audit)", async () => {
  render(<SandLab hero />);
  await waitFor(() => expect(screen.getByTestId("sand-fallback")).toBeInTheDocument());
  expect(screen.getByRole("heading", { level: 1, name: "Hi, I’m Liam." })).toBeInTheDocument();
  expect(document.getElementById("projects")).not.toBeNull();
  for (const href of ["/eventread", "/cyvore", "/pulse"]) expect(document.querySelector(`#projects a[href="${href}"]`)).not.toBeNull();
  expect(document.querySelector('#projects a[href="/about"]')).not.toBeNull();   // (the pull on to About)
  expect(document.documentElement.dataset.loader).toBeUndefined();   // (never locked)
});

test("without WebGL, arriving at /#projects (Back from a case study) lands on the projects, not the top (final review #7)", async () => {
  window.history.replaceState(null, "", "/#projects");
  const seen: string[] = [];
  Element.prototype.scrollIntoView = function (this: Element) { seen.push(this.id); };
  render(<SandLab hero />);
  await waitFor(() => expect(seen).toContain("projects"));
  window.history.replaceState(null, "", "/");
});

test("the index leads with the Cyvore new website teaser, then Orbit second, the other five studies, and Coming soon at 08 (Liam, 2026-12-05)", async () => {
  window.history.replaceState(null, "", "/");
  render(<SandLab hero />);
  await waitFor(() => expect(screen.getByTestId("sand-fallback")).toBeInTheDocument());
  const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
  expect(names).toEqual(["Cyvore · New website", "Orbit", "Nordic Logic", "Eventread", "Cyvore", "Marni Came", "Pulse", "Coming soon"]);
  const teaser = screen.getByRole("link", { name: /Cyvore · New website/ });
  expect(teaser).toHaveAttribute("href", "/cyvore-new");
  expect(teaser).toHaveTextContent("In progress");
  expect(teaser).toHaveTextContent("01");
  const orbit = screen.getByRole("link", { name: /Orbit/ });
  expect(orbit).toHaveAttribute("href", "/orbit");
  expect(orbit).toHaveTextContent("02");
  expect(orbit).not.toHaveTextContent("In progress");
  expect(screen.getByRole("link", { name: /Pulse/ })).toHaveTextContent("07");
  expect(screen.getByRole("link", { name: /Marni Came/ })).toHaveAttribute("href", "/marni-came");
  // the next one, still being made: a card that opens nothing
  const soon = screen.getByText("Coming soon").closest(".card")!;
  expect(soon.closest("a")).toBeNull();
  expect(soon).toHaveTextContent("08");
  expect(screen.queryByText(/more coming soon/i)).toBeNull();
});
