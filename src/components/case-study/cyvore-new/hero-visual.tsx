import { FILMS } from "@/content/case-studies/cyvore-new";
import { Film } from "./media";
import "./cyvore-new.css";

/** The approved homepage, moving: the first thing seen. */
export function CyvoreNewHero() {
  return <Film film={FILMS.hero} className="hero-film" first />;
}
