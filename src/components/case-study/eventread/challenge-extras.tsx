/** The night panel, as the live product words it (components/ui/EventListPanel.tsx in the Eventread repo). */
const NIGHTS = [
  { date: "Feb 22, 2027", badge: "safe", say: "No conflicts", line: "No competing events found on this date." },
  { date: "Mar 5, 2027", badge: "plain", say: "Not checked", line: "No listings available for this city, so this date could not be checked." },
  { date: "Dec 25, 2026", badge: "plain", say: "No competing shows", holiday: "Christmas Day", line: "Most venues dark." },
] as const;

/** Each challenge's final state: what an empty night says now, in the product's own words, and what the score came down to. */
export function EventreadChallengeExtras({ index }: { index: number }) {
  if (index === 0)
    return (
      <ul className="ev nights" aria-label="What an empty night says">
        {NIGHTS.map((n) => (
          <li key={n.say} data-product>
            <b>{n.date}</b>
            <span className={`badge ${n.badge}`}>{n.say}</span>
            <p>{"holiday" in n && <strong>{n.holiday}</strong>}{n.line}</p>
          </li>
        ))}
      </ul>
    );
  return (
    <dl className="ev counts">
      <div><dt>real listings scored</dt><dd>3,172</dd></div>
      <div><dt>different scores came out</dt><dd>27</dd></div>
      <div>
        <dt data-product><span className="badge lg safe">Safe</span><span className="badge lg threat">Threat</span><span className="badge lg crit">Critical</span></dt>
        <dd>3</dd>
      </div>
    </dl>
  );
}
