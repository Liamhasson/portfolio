import Link from "next/link";
import { HERO_SKILLS } from "@/lib/hero-drawing";
import "./hero-ways.css";

/** A line of the hero copy: on screen from the first frame (no rise; Liam, 2026-10-11). */
function Still({ children }: { children: React.ReactNode }) {
  return <span className="block pb-[0.12em]">{children}</span>;
}

/** The name and the line, in the middle under what the sand is (Liam, 2026-12-30); `children`: the row of words. */
export function HeroCopy({ children }: { children: React.ReactNode }) {
  return (
    <div data-copy="" className="hero-copy">
      <h1 data-exit="0" className="text-[clamp(40px,4.2vw,80px)] font-normal leading-[1.02] tracking-[-0.02em]">
        <Still>Hi, I&rsquo;m Liam.</Still>
      </h1>
      {/* what I do, first (Liam, 2026-12-30); "If I can imagine it, I can build it" is in front of the ball (manifesto.tsx) */}
      <p className="mt-[0.5em] text-[clamp(17px,1.6vw,25px)] font-normal leading-[1.3]">
        <span data-exit="1" data-line="" className="block w-fit mx-auto hero-line">
          <Still>I design digital products and build them in code.</Still>
        </span>
      </p>
      {children}
      {/* the short way to the projects (Liam, 2026-12-30): the nav's own anchor, so it glides there as that does */}
      <a href="#projects" data-exit="2" className="hw-see">See the work</a>
    </div>
  );
}

/**
 * The hero's words before the story's code is there (Liam, 2026-12-30: name and role from the first second): in the page's
 * own HTML, exactly where the story then puts its own (hero-overlay.tsx), so nothing moves when it takes over. Only while the
 * loader is on (hero-ways.css .hero-first): never over a page that opens further down, or over the plain version.
 */
export function HeroFirst() {
  return (
    <div className="hero-first pointer-events-none fixed inset-0 z-10 text-[#f4efe9]">
      <HeroCopy>
        <nav aria-label="What I build" className="hw-row">
          {HERO_SKILLS.map((s) => <Link key={s.word} href={s.href} aria-label={`${s.word}: ${s.project}`}>{s.word}</Link>)}
        </nav>
      </HeroCopy>
    </div>
  );
}
