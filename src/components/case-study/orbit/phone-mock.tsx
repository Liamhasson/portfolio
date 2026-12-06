import type { CSSProperties, ReactNode, Ref } from "react";
import { APP_BACKGROUND, GLASS, PHONE, safeArea } from "./phone-geometry";
import { StatusBar } from "./phone-status";

/* The one phone mockup for every app video on the page (Liam, round 4: "all videos from the app must be presented in a
   mockup, the same one"). It is the hero's and the Solution's phone seen flat: the same body, rim, glass, corner radii and
   island (phone-geometry.ts), drawn in CSS, so it costs no renderer. Two ways a screen sits in it, and neither ever crops
   the app:
   - "safe": an Orbit loop (the bare 390 x 844 app). As on the 3D phone, it sits in the glass's safe area, below the island
     and clear of the corners, on the app's own background, so the glass reads as one screen, with the 3D phone's own status
     bar (9:41) in the band above it.
   - "full": a recording of a whole phone screen (Duolingo, Knowunity: status bar and all). It fills the glass, its own
     status bar under the island, as on a real phone; the glass takes the recording's shape. */

export type PhoneFit = "safe" | "full";
const pc = (v: number, of: number) => `${(v / of) * 100}%`;

/** Every size in the mockup, as percentages of its box, for a screen of `screen` px shown `fit`. */
export function phoneMockLayout(fit: PhoneFit, screen: { width: number; height: number }) {
  const gw = GLASS.width;
  const gh = fit === "full" ? (gw * screen.height) / screen.width : GLASS.height;
  const bw = PHONE.width, bh = gh + (PHONE.height - GLASS.height);
  const inset = (PHONE.width - GLASS.width) / 2;
  const app = fit === "full" ? { x: 0, y: 0, width: gw, height: gh } : safeArea(GLASS, screen);
  return {
    aspect: `${bw} / ${bh}`,
    body: `${pc(PHONE.radius, bw)} / ${pc(PHONE.radius, bh)}`,
    glass: { left: pc(inset, bw), right: pc(inset, bw), top: pc(inset, bh), bottom: pc(inset, bh), radius: `${pc(GLASS.radius, gw)} / ${pc(GLASS.radius, gh)}` },
    island: { top: pc(GLASS.island.top, gh), width: pc(GLASS.island.width, gw), height: pc(GLASS.island.height, gh) },
    screen: { left: pc(app.x, gw), top: pc(app.y, gh), width: pc(app.width, gw), height: pc(app.height, gh) },
    /** the status band above the app (glass units; 0 when the recording has its own status bar) */
    band: fit === "full" ? 0 : app.y,
    bandHeight: pc(app.y, gh),
  };
}

export function PhoneMock({ fit = "safe", screen, children, screenRef, className }: {
  fit?: PhoneFit; screen: { width: number; height: number }; children: ReactNode; screenRef?: Ref<HTMLDivElement>; className?: string;
}) {
  const L = phoneMockLayout(fit, screen);
  const { radius, ...glassBox } = L.glass;
  const glass: CSSProperties = { ...glassBox, borderRadius: radius, background: fit === "safe" ? APP_BACKGROUND : undefined };
  return (
    <div className={className ? `pm ${className}` : "pm"} data-fit={fit} style={{ aspectRatio: L.aspect, borderRadius: L.body }}>
      <div className="pm-glass" style={glass}>
        <div ref={screenRef} className="pm-screen" style={L.screen}>{children}</div>
        {L.band > 0 && <StatusBar band={L.band} width="100%" height={L.bandHeight} className="pm-status" />}
        <span className="pm-island" aria-hidden="true" style={L.island} />
      </div>
    </div>
  );
}
