import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { pulse } from "@/content/case-studies/pulse";
import { ChallengeList } from "./challenge-list";
import { isPairChallenge, isStoryChallenge } from "@/lib/case-studies/types";

test("challenges: labelled section, one item per challenge, three parts each", () => {
  render(<ChallengeList challenges={pulse.challenges} />);
  const section = screen.getByRole("region", { name: "Challenges" });
  const items = within(section).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  expect(within(items[0]).getByRole("heading", { level: 3 })).toHaveTextContent("The Injury Log read as medical advice");
  expect(within(items[0]).getByText(/4 of 6 testers/)).toBeInTheDocument();
});

test("challenges: the did and changed parts render, inside an explicit list", () => {
  render(<ChallengeList challenges={pulse.challenges} />);
  const list = screen.getByRole("list");
  expect(list).toHaveAttribute("role", "list");
  const [first] = within(list).getAllByRole("listitem");
  const c = pulse.challenges[0];
  if (isPairChallenge(c) || isStoryChallenge(c)) throw new Error("Pulse tells its challenges as steps");
  expect(within(first).getByText(c.did)).toBeInTheDocument();
  expect(within(first).getByText(c.changed)).toBeInTheDocument();
});

test("challenges: a study's after-block renders under the list, inside the section", () => {
  const After = () => <p>under the three</p>;
  render(<ChallengeList challenges={pulse.challenges} After={After} />);
  const section = screen.getByRole("region", { name: "Challenges" });
  expect(within(section).getByText("under the three")).toBeInTheDocument();
  expect(within(screen.getByRole("list")).queryByText("under the three")).toBeNull();
});
