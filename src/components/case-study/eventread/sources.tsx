/** Berlin in November 2026, one dot a show: Ticketmaster listed 93; JamBase listed 487, and 436 of those weren't on
 *  Ticketmaster. The 436 fill in after the 93, once, when the picture comes on screen (globals: .sources in eventread.css). */
const ROWS = 14, STEP = 20;
const dots = (from: number, count: number) =>
  Array.from({ length: count }, (_, k) => `M${Math.floor((from + k) / ROWS) * STEP + 10} ${((from + k) % ROWS) * STEP + 10}h0`).join("");
const COLS = Math.ceil((93 + 436) / ROWS);

export function EventreadSources() {
  return (
    <figure className="p sources">
      <svg viewBox={`0 0 ${COLS * STEP} ${ROWS * STEP}`} role="img" aria-label="One dot for each show in Berlin in November 2026: 93 were on Ticketmaster, 436 more were only on JamBase">
        <path className="s-tm" d={dots(0, 93)} />
        <path className="s-jb" d={dots(93, 436)} />
      </svg>
      <figcaption>
        <span><b>93</b>on Ticketmaster</span>
        <span><b>436</b>more, only on JamBase</span>
        <span className="label">Berlin, November 2026</span>
      </figcaption>
    </figure>
  );
}
