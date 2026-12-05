import Image from "next/image";
import { orbit } from "@/content/case-studies/orbit";
import "./orbit.css";

/** Board frame 01: a placeholder still (the composed frame: the phone on Today, Orbit calm beside it) until the 3D hero is built. */
export function OrbitHeroVisual() {
  const { peek } = orbit;
  return (
    <div className="hero-still" data-product>
      <Image src={peek.src} alt={peek.alt} width={peek.width} height={peek.height} sizes="(min-width: 1100px) 52vw, 100vw" priority />
    </div>
  );
}
