import { Icon } from "../icons";
import { LazyVideo } from "../lazy-video";

/** The ending: the prototype to open (the same overlay as the Solution's button, onboarding-proto.ts), beside the screen a
 *  finished challenge gets, in the slim phone. */
export function PulseOutcome() {
  return (
    <>
      <button type="button" className="ob-try" data-proto-open="">Tap through it yourself<Icon name="arrow-right" /></button>
      <div className="done" data-product>
        <div className="phone"><div className="phone-screen">
          <LazyVideo src="/case-studies/pulse/challenge-done.mp4" poster="/case-studies/pulse/challenge-done-poster.jpg" label="Challenge completed: you finished the Strength Development challenge" />
        </div></div>
      </div>
    </>
  );
}
