import { FILMS } from "@/content/case-studies/cyvore";
import { Film } from "./media";
import "./cyvore.css";

/** The approved homepage, moving: the first thing seen. */
export function CyvoreHero() {
  return <Film film={FILMS.hero} className="hero-film" first />;
}
