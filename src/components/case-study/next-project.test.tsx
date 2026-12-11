import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { NextProject } from "./next-project";

test("next project loops Orbit → Nordic Logic → Eventread → Cyvore → Marni Came → Pulse → Orbit", () => {
  const { rerender } = render(<NextProject from="eventread" />);
  expect(screen.getByRole("link", { name: /Next project: Cyvore/ })).toHaveAttribute("href", "/cyvore");
  rerender(<NextProject from="cyvore" />);
  expect(screen.getByRole("link", { name: /Next project: Marni Came/ })).toHaveAttribute("href", "/marni-came");
  rerender(<NextProject from="marni-came" />);
  expect(screen.getByRole("link", { name: /Next project: Pulse/ })).toHaveAttribute("href", "/pulse");
  rerender(<NextProject from="pulse" />);
  expect(screen.getByRole("link", { name: /Next project: Orbit/ })).toHaveAttribute("href", "/orbit");
  rerender(<NextProject from="orbit" />);
  expect(screen.getByRole("link", { name: /Next project: Nordic Logic/ })).toHaveAttribute("href", "/nordic-logic");
  rerender(<NextProject from="nordic-logic" />);
  expect(screen.getByRole("link", { name: /Next project: Eventread/ })).toHaveAttribute("href", "/eventread");
});

test("the Cyvore new website teaser opens onto the first finished study (spec 2026-11-25 §2)", () => {
  render(<NextProject from="cyvore-new" />);
  expect(screen.getByRole("link", { name: /Next project: Orbit/ })).toHaveAttribute("href", "/orbit");
});
