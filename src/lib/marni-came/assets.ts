/** Every Marni Came file the case study and the band site serve (built by tools/marni-came/build-assets.sh). */
const R = "/case-studies/marni-came";

export const MC_ASSETS = {
  /** Drop Dead live at Lido: the solo, then the drummer's view (Liam, 2026-10-20). */
  heroLoop: `${R}/video/hero-burn.mp4`,
  heroPoster: `${R}/video/hero-burn.jpg`,
  releaseLoop: `${R}/video/release-loop.mp4`,
  releasePoster: `${R}/video/release-loop.jpg`,
  releaseVideo: `${R}/video/after-heartbreaks.mp4`,
  releaseVideoPoster: `${R}/video/after-heartbreaks.jpg`,
  /** The playground's own file: Dopamine live at Badehaus (its poster graded to the brand). */
  dopamineVideo: "/playground/dopamine.mp4",
  dopamineVideoPoster: `${R}/video/dopamine.jpg`,
  wordmark: `${R}/logo/wordmark.svg`,
  wordmarkBone: `${R}/logo/wordmark-bone.svg`,
  wordmarkBlack: `${R}/logo/wordmark-black.svg`,
  wordmarkDistressed: `${R}/logo/wordmark-distressed.svg`,
  wordmarkDistressedBone: `${R}/logo/wordmark-distressed-bone.svg`,
  logoBurned: `${R}/logo/burned.jpg`,
  cover: `${R}/cover-after-heartbreaks.jpg`,
  /** The stage flag as Liam mocked it up (2026-10-25), set on a dark tile (sources/stage-flag-mockup.webp). */
  flag: `${R}/merch/stage-flag.jpg`,
  /** The shirts as photographed (Liam's shoot, 2026-10-25): the faces print and the wordmark print. */
  shirtFaces: `${R}/merch/shirt-faces.jpg`,
  shirtWordmark: `${R}/merch/shirt-wordmark.jpg`,
  posters: { lido: `${R}/posters/lido.jpg`, badehaus24: `${R}/posters/badehaus-2024.jpg`, badehaus23: `${R}/posters/badehaus-2023.jpg`, endOfTerm: `${R}/posters/end-of-term.jpg` },
  moves: { burn: `${R}/moves/burn.jpg`, doubled: `${R}/moves/doubled.jpg`, lens: `${R}/moves/lens.jpg`, blowout: `${R}/moves/blowout.jpg` },
  switchPhoto: `${R}/switch.jpg`,
  /** Moments of the film-burn footage in the brand's amber (burnfx.py), for the switch's Burn and the Burn swatch. */
  burns: [0, 1, 2, 3, 4, 5].map((i) => `${R}/burn/${i}.jpg`),
  /** The After Heartbreaks video's own burned frames, for Imagery (sources in tools/marni-came/sources/burned). */
  burned: [0, 1, 2, 3, 4, 5, 6].map((i) => `${R}/burned/${i}.jpg`),
  /** The burn moving on its own, screened over the band site's hero. */
  burnLoop: `${R}/video/burn-loop.mp4`,
  /** The crowd during Dopamine at Badehaus, 4:5: the Problem's half until 31 Dec 2026, on no page now. */
  problemLoop: `${R}/video/problem-burn.mp4`,
  problemPoster: `${R}/video/problem-burn.jpg`,
  /** Nine of the thirteen cameras in the Dopamine live video, black and white (tools/marni-came/angles.sh). */
  dopamineCameras: `${R}/dopamine-cameras.jpg`,
  fanPhoto: `${R}/fan-lido.jpg`,
  glowAllowed: `${R}/glow-allowed.jpg`,
  /** The four of you in 'b&w clothes 2': Pedro, Sami, Liam, Rikki, left to right. */
  bandGroup: `${R}/band/group.jpg`,
  /** The same portrait, lighter, for the case study: it loads with the first view (budget: 1 MB of images). */
  bandGroupStudy: `${R}/band/group-1720.jpg`,
  /** The Strategy section's references: Wikimedia Commons photos, graded (credits in tools/marni-came/sources/refs). */
  refs: { bowie: `${R}/refs/bowie.jpg`, cobain: `${R}/refs/cobain.jpg`, grohl: `${R}/refs/grohl.jpg`, maneskin: `${R}/refs/maneskin.jpg` },
  /** Liam handing a beer to the crowd mid-song, for the USP (Liam, 2026-10-25). */
  cheers: `${R}/cheers.jpg`,
  /** The meet-up before Badehaus 2024, for the moodboard. */
  backstage: `${R}/backstage.jpg`,
  /** The video's own doubles, by file; the moodboard's order and credits live with the component. */
  doubled: {
    "01": `${R}/doubled/01.jpg`, "02": `${R}/doubled/02.jpg`, "03": `${R}/doubled/03.jpg`, "04": `${R}/doubled/04.jpg`, "05": `${R}/doubled/05.jpg`,
    "06": `${R}/doubled/06.jpg`, "07": `${R}/doubled/07.jpg`, "08": `${R}/doubled/08.jpg`, "09": `${R}/doubled/09.jpg`, "10": `${R}/doubled/10.jpg`,
    tall: `${R}/doubled/tall.jpg`, sameFrame: `${R}/doubled/same-frame.jpg`,
  },
  tracks: {
    // (energy: how loud each moment is, where it hits and its waveform, for the audio button: tools/marni-came/energy.py)
    afterHeartbreaks: { src: `${R}/audio/after-heartbreaks.m4a`, peaks: `${R}/audio/after-heartbreaks.peaks.json`, energy: `${R}/audio/after-heartbreaks.energy.json` },
    dopamine: { src: `${R}/audio/dopamine.m4a`, peaks: `${R}/audio/dopamine.peaks.json`, energy: `${R}/audio/dopamine.energy.json` },
    /** The playground's own files (its energy lives with the study's). */
    youllBeYou: { src: "/playground/youll-be-you.m4a", peaks: "/playground/youll-be-you.peaks.json", energy: `${R}/audio/youll-be-you.energy.json` },
  },
} as const;

/** Every path in the manifest, for the asset test. */
export function assetPaths(node: unknown = MC_ASSETS): string[] {
  if (typeof node === "string") return [node];
  if (node && typeof node === "object") return Object.values(node).flatMap((v) => assetPaths(v));
  return [];
}
