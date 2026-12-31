import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { NextProject } from "./next-project";

test("next project loops Orbit → Cyvore → Eventread → Nordic Logic → Pulse → Marni Came → back", () => {
  const { rerender } = render(<NextProject from="eventread" />);
  expect(screen.getByRole("link", { name: /Next project: Nordic Logic/ })).toHaveAttribute("href", "/nordic-logic");
  rerender(<NextProject from="marni-came" />);
  expect(screen.getByRole("link", { name: /Next project: Orbit/ })).toHaveAttribute("href", "/orbit");
  rerender(<NextProject from="pulse" />);
  expect(screen.getByRole("link", { name: /Next project: Marni Came/ })).toHaveAttribute("href", "/marni-came");
  rerender(<NextProject from="cyvore" />);
  expect(screen.getByRole("link", { name: /Next project: Eventread/ })).toHaveAttribute("href", "/eventread");
  rerender(<NextProject from="orbit" />);
  expect(screen.getByRole("link", { name: /Next project: Cyvore/ })).toHaveAttribute("href", "/cyvore");
  rerender(<NextProject from="nordic-logic" />);
  expect(screen.getByRole("link", { name: /Next project: Pulse/ })).toHaveAttribute("href", "/pulse");
});

test("every study has its design wherever it peeks in: in one place, none left inside a study's own styles", () => {
  const css = readFileSync("src/components/case-study/next-project.css", "utf8");
  for (const p of ["or", "cy", "er", "nl", "pu", "mc"]) for (const part of ["", "-text", "-next", "-title", "-line", p === "pu" ? "-phone" : "-frame"]) expect(css).toContain(`.cs nav.next .${p}${part} {`);
});
