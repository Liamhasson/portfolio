/** Testers, one figure each, the ones who said it lit: "4 of 6" as people rather than a percentage. */
export function People({ n, of = 6 }: { n: number; of?: number }) {
  return (
    <span className="people" role="img" aria-label={`${n} of ${of} testers`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 24 30" aria-hidden="true" data-on={i < n || undefined}><circle cx="12" cy="7" r="6" /><path d="M1 29c0-7.2 4.6-12 11-12s11 4.8 11 12z" /></svg>
      ))}
    </span>
  );
}
