import Image from "next/image";
import { useId } from "react";
import { InUse } from "../in-use";

/** How it works (storyboard, Liam, 31 Dec 2026): after the testing, the two features that carry the habit, then the brand as one strip. */
export function PulseHowItWorks() {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block="supporting" className="f how">
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">How it works</h2>
          <h3 className="big"><b>You pick the challenge,</b> and only you can see it.</h3>
          <p className="q">They’re designed to follow your own progress. When one ends, you can start another.</p>
        </div>
        <InUse className="p" src="/case-studies/pulse/in-use-gym-2.jpg" shape="4 / 3" at={50} atPhone={51} wide="60vw"
          alt="A woman in a gym with Pulse’s Challenges on her phone: Strength Development in progress, and more to browse" />
      </div>
      <div className="g12 pair r">
        <InUse className="p" src="/case-studies/pulse/in-use-breakfast-2.jpg" shape="4 / 3" at={45} atPhone={53} wide="60vw"
          alt="A father in his kitchen at breakfast with Pulse’s Build your routine on his phone, his son eating behind him" />
        <div className="t">
          <h3 className="big"><b>Your week comes planned,</b> and you can always change it.</h3>
          <p className="q">It’s designed to plan training and resting days around your goal, with similar activities to choose from. This is the screen that introduces it.</p>
        </div>
      </div>
      <p className="q brand-line">I designed the brand too: the logo, the app icon and a billboard mock-up.</p>
      <div className="brand">
        <div className="b-logo"><Image src="/case-studies/pulse/logo.svg" alt="Pulse logo" width={96} height={96} unoptimized /></div>
        <div className="b-icon"><Image src="/case-studies/pulse/app-icon.jpg" alt="Pulse app icon" width={700} height={542} sizes="(min-width: 1100px) 300px, 100vw" /></div>
        <div className="b-board"><Image src="/case-studies/pulse/billboard.jpg" alt="A mock-up of a Pulse billboard: You set the goal, we show the way" width={1600} height={1066} sizes="(min-width: 1100px) 46vw, 100vw" /></div>
      </div>
    </section>
  );
}
