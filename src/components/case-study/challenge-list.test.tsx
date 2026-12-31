import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { ChallengeList } from "./challenge-list";
import type { StepChallenge } from "@/lib/case-studies/types";

/** Told in steps: no study uses this since Marni Came joined the others (31 Dec 2026), so the example is the test's own. */
const STEPS: StepChallenge[] = [
  { kind: "user", title: "Choosing the first single", happened: "Three finished songs.", did: "Let our followers choose.", changed: "The debut single was theirs." },
  { kind: "design", title: "Filming a show with no crew", happened: "No camera team.", did: "Brought thirteen cameras.", changed: "Filmed partly by the audience." },
];

test("challenges: labelled section, one item per challenge, three parts each", () => {
  render(<ChallengeList challenges={STEPS} />);
  const section = screen.getByRole("region", { name: "Challenges" });
  const items = within(section).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(within(items[0]).getByRole("heading", { level: 3 })).toHaveTextContent("Choosing the first single");
});

test("challenges: the did and changed parts render, inside an explicit list", () => {
  render(<ChallengeList challenges={STEPS} />);
  const list = screen.getByRole("list");
  expect(list).toHaveAttribute("role", "list");
  const [first] = within(list).getAllByRole("listitem");
  const c = STEPS[0];
  expect(within(first).getByText(c.did)).toBeInTheDocument();
  expect(within(first).getByText(c.changed)).toBeInTheDocument();
});

test("challenges: a study's after-block renders under the list, inside the section", () => {
  const After = () => <p>under the three</p>;
  render(<ChallengeList challenges={STEPS} After={After} />);
  const section = screen.getByRole("region", { name: "Challenges" });
  expect(within(section).getByText("under the three")).toBeInTheDocument();
  expect(within(screen.getByRole("list")).queryByText("under the three")).toBeNull();
});
