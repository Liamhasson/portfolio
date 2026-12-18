import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { pulse } from "@/content/case-studies/pulse";
import { CaseStudyPage } from "./case-study-page";

test("the frame in order: hero, at a glance, middle, challenges, impact, next", () => {
  const Middle = () => <section aria-label="Middle">middle</section>;
  const HeroVisual = () => <div>visual</div>;
  const ChallengeExtras = ({ index }: { index: number }) => <div>extras {index}</div>;
  render(<CaseStudyPage study={pulse} Middle={Middle} HeroVisual={HeroVisual} ChallengeExtras={ChallengeExtras} />);
  const landmarks = screen
    .getAllByRole("region")
    .map((r) => r.getAttribute("aria-label") ?? r.querySelector("h2")?.textContent);
  expect(landmarks).toEqual(["Middle", "Challenges", "Impact"]);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Pulse");
  expect(screen.getByRole("link", { name: "Back to projects" })).toHaveAttribute("href", "/#projects"); // Back goes to the projects index, in the story (Liam, 2026-10-11)
  expect(screen.getByRole("link", { name: /Next project: Cyvore · New website/ })).toBeInTheDocument(); // Pulse → Cyvore · New website since 2026-12-18
  expect(document.querySelector("article")).toHaveAttribute("data-world", "pulse");
  expect(screen.getByText("visual")).toBeInTheDocument();
  expect(screen.getByText("extras 2")).toBeInTheDocument();
  expect(screen.getAllByText("What happened")).toHaveLength(pulse.challenges.length);
  expect(screen.getByRole("img", { name: /approved Cyvore homepage/ })).toBeInTheDocument(); // the next study peeks in
});

test("an entry's Shell renders inside the article, after Back", () => {
  const Middle = () => <section aria-label="Middle">middle</section>;
  render(<CaseStudyPage study={pulse} Middle={Middle} HeroVisual={() => <div />} ChallengeExtras={() => null} Shell={() => <i data-testid="shell" />} />);
  const shell = screen.getByTestId("shell");
  expect(document.querySelector("article")).toContainElement(shell);
  const back = screen.getByRole("link", { name: "Back to projects" });
  expect(back.compareDocumentPosition(shell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
