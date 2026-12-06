/* The phone's flat geometry, shared by the 3D phone (phone3d.ts) and the flat mockup (phone-mock.tsx), with no three.js
   import, so the flat mockup costs nothing: the body and glass sizes, the island, and where an app screen sits on the
   glass (its safe area). World units are the ScanMySMS phone's CSS px (172 x 352 at scale 1). */

export type Rect = { x: number; y: number; width: number; height: number };

/** buildPhone()'s body: 172 x 352, 14 deep, plan radius 32, bevel 3.4. */
export const PHONE = { width: 172, height: 352, depth: 14, radius: 32, bevel: 3.4 } as const;

/**
 * buildPhone()'s glass: plate(160, 340, 26), 0.12 above the body's face (z = depth / 2 + 0.12). The island is the one the
 * approved board drew on this glass (top 6, 15 high, about 52 wide; ScanMySMS's flat CSS island is 46 x 13 at top 6).
 */
export const GLASS = {
  width: 160, height: 340, radius: 26, z: PHONE.depth / 2 + 0.12,
  island: { top: 6, width: 52, height: 15 },
} as const;

/** The raw app screen (CSS px; the loops are this at 2x). */
export const APP_SCREEN = { width: 390, height: 844 } as const;
/** The app's background: the margins of a contained screen blend into it. */
export const APP_BACKGROUND = "#0d1020";

/** The safe area's bands, in glass units: the gap under the island, the home band, the least clearance from the corner arcs. */
const STATUS_GAP = 3, HOME_BAND = 10, CORNER_CLEAR = 1;

/** Is (x, y) inside a w x h rounded rect (corner radius r), at least `margin` from its edge? */
export function insideRoundedRect(x: number, y: number, rect: { width: number; height: number; radius: number }, margin = 0): boolean {
  const { width: w, height: h } = rect, r = Math.min(rect.radius, w / 2, h / 2);
  if (x < margin || y < margin || x > w - margin || y > h - margin) return false;
  const cx = Math.min(Math.max(x, r), w - r), cy = Math.min(Math.max(y, r), h - r);
  return Math.hypot(x - cx, y - cy) <= r - margin;
}

type GlassSpec = { width: number; height: number; radius: number; island: { top: number; width: number; height: number } };

/**
 * Where the app screen sits on the glass (glass units, origin at the glass's top-left): below the island and a small gap
 * (the status bar's band), above the home band, centred, at the app's own aspect (object-fit: contain), and shrunk until
 * all four corners clear the glass's corner arcs. On ScanMySMS's glass: top 24, bottom 10, about 141.4 x 306.
 */
export function safeArea(glass: GlassSpec = GLASS, screen: { width: number; height: number } = APP_SCREEN): Rect {
  const aspect = screen.width / screen.height;
  const top = glass.island.top + glass.island.height + STATUS_GAP, band = glass.height - top - HOME_BAND;
  let h = Math.min(band, glass.width / aspect);
  for (let i = 0; i < 400; i++) {
    const w = h * aspect, x = (glass.width - w) / 2, y = top + (band - h) / 2;
    const ok = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].every(([px, py]) => insideRoundedRect(px, py, glass, CORNER_CLEAR));
    if (ok) return { x, y, width: w, height: h };
    h *= 0.995;
  }
  throw new Error("safeArea: no fit");
}
