import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { NextProject } from "./next-project";

test("next project loops Cyvore · New website → Orbit → Nordic Logic → Eventread → Cyvore → Marni Came → Pulse → back", () => {
  const { rerender } = render(<NextProject from="eventread" />);
  expect(screen.getByRole("link", { name: /Next project: Cyvore/ })).toHaveAttribute("href", "/cyvore");
  rerender(<NextProject from="cyvore" />);
  expect(screen.getByRole("link", { name: /Next project: Marni Came/ })).toHaveAttribute("href", "/marni-came");
  rerender(<NextProject from="marni-came" />);
  expect(screen.getByRole("link", { name: /Next project: Pulse/ })).toHaveAttribute("href", "/pulse");
  rerender(<NextProject from="pulse" />);
  expect(screen.getByRole("link", { name: /Next project: Cyvore · New website/ })).toHaveAttribute("href", "/cyvore-new");
  rerender(<NextProject from="cyvore-new" />);
  expect(screen.getByRole("link", { name: /Next project: Orbit/ })).toHaveAttribute("href", "/orbit");
  rerender(<NextProject from="orbit" />);
  expect(screen.getByRole("link", { name: /Next project: Nordic Logic/ })).toHaveAttribute("href", "/nordic-logic");
  rerender(<NextProject from="nordic-logic" />);
  expect(screen.getByRole("link", { name: /Next project: Eventread/ })).toHaveAttribute("href", "/eventread");
});
