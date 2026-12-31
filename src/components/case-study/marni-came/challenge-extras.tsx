import { MC_ASSETS } from "@/lib/marni-came/assets";

const PICTURES = [
  { src: MC_ASSETS.fanPhoto, alt: "A fan headbanging at the Lido show", credit: "Photo: BIMM Institute Berlin" },
  { src: MC_ASSETS.dopamineCameras, alt: "Nine camera angles from the Dopamine live video: on the microphone, the drums, the guitar and the bass, behind the stage, and in the crowd’s hands" },
];

/** Each challenge beside the people it was handed to: a fan at Lido, then the show through nine of its thirteen cameras. */
export function MarniCameChallengeExtras({ index }: { index: number }) {
  const p = PICTURES[index];
  return (
    <figure className="ev mc-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.src} alt={p.alt} loading="lazy" />
      {p.credit && <figcaption className="mc-cap">{p.credit}</figcaption>}
    </figure>
  );
}
