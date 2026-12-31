import Image from "next/image";
import { People } from "./people";

/** Each challenge's evidence (31 Dec 2026): how many of the six testers, as people, on the finished screen it led to. */
export function PulseChallengeExtras({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="ev shot hand" data-product>
        <Image src="/case-studies/pulse/training-log-hand.webp" alt="The Training Log in a hand: a weekly goal of 3 workouts, current focus Strength, the most booked activities and trainers" width={960} height={1700} sizes="(min-width: 1100px) 34vw, 80vw" />
        <p><People n={4} /> 4 of 6 read the Injury Log as medical advice</p>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="ev shot plan" data-product>
        <Image src="/case-studies/pulse/my-routine.webp" alt="My Routine: Build strength, 3 days a week, from your onboarding goals, with each day’s activity and studios to pick from" width={2000} height={1314} sizes="(min-width: 1100px) 60vw, 100vw" />
        <p><People n={5} /> 5 of 6 expected to set a goal first</p>
      </div>
    );
  }
  return (
    <div className="ev rounds">
      <p><span>Round one</span><People n={4} /><b>4 of 6 thought challenges were public.</b></p>
      <p><span>Round two</span><People n={6} /><b>6 of 6 understood they’re private.</b></p>
    </div>
  );
}
