import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { cyvore } from "@/content/case-studies/cyvore";
import { eventread } from "@/content/case-studies/eventread";
import { pulse } from "@/content/case-studies/pulse";
import { Outcome } from "./outcome";

test("outcome with a quote", () => {
  render(<Outcome outcome={cyvore.outcome} />);
  expect(screen.getByRole("region", { name: "Outcome" })).toBeInTheDocument();
  const quote = screen.getByRole("blockquote");
  expect(quote).toHaveTextContent("everyone's happy");
  // Board copy (Part C appendix A): the quote in curly marks, name and title on their own lines.
  expect(quote.textContent).toBe(`\u201c${cyvore.outcome.quote!.text}\u201d`);
  expect(screen.getByText("Business development manager")).toBeInTheDocument();
  expect(screen.getByText("Cyvore")).toBeInTheDocument();
});

test("outcome with a link", () => {
  render(<Outcome outcome={eventread.outcome} />);
  const link = screen.getByRole("link", { name: /Try it/ });
  expect(link).toHaveAttribute("href", "https://eventread.vercel.app");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noreferrer");
  expect(link).toHaveAccessibleName(/^Try it\s*\(opens in a new tab\)$/);
  // and the address in the first line is a link too, as on the board
  expect(screen.getByRole("link", { name: /^eventread\.vercel\.app/ })).toHaveAttribute("href", "https://eventread.vercel.app");
});

test("outcome with neither quote nor link renders just its lines", () => {
  render(<Outcome outcome={pulse.outcome} />);
  for (const line of pulse.outcome.lines) {
    expect(screen.getByText(line)).toBeInTheDocument();
  }
  expect(pulse.outcome.lines).toHaveLength(2);
  expect(screen.queryByRole("blockquote")).not.toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("a study can name the section itself (Orbit: Outcome, as it has no impact to report)", async () => {
  const { orbit } = await import("@/content/case-studies/orbit");
  render(<Outcome outcome={orbit.outcome} />);
  expect(screen.getByRole("region", { name: "Outcome" })).toBeInTheDocument();
  expect(screen.queryByText("Impact")).toBeNull();
});
