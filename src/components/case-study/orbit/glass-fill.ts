/* The glass around the app: the 390 x 844 app sits in the glass's safe area (phone3d.ts GLASS_LAYER), and around it the
   glass must read as the same screen on every frame and never show a line. Moved out of the hero (hero-visual.tsx) so the
   Solution's pinned phone paints its glass the same way. */
import { GLASS_LAYER } from "./phone3d";
import { glassFillGrid } from "./hero-timeline";

/** The loops' frames (780 x 1688: the app at 2x). */
export const LOOP_PX = { width: 780, height: 1688 };
/** The glass's margins: how far (app px) what touches the app's edge carries out before it is the screen's ground. */
const FILL_FADE = 6;

export type GlassFill = { paint(video: HTMLVideoElement): void };

/** Paints `fill` (a canvas over the whole glass, under the app) from a loop's current frame. Call `paint` on each new
    frame of the loop on show. Null when the canvas has no 2D context. */
export function createGlassFill(fill: HTMLCanvasElement): GlassFill | null {
  // The app sits in the glass's safe area; around it, the glass must read as the same screen on every frame and never
  // show a line. On each new frame of the loop (requestVideoFrameCallback):
  //  - the frame is averaged down to cells of ~16 app px (five half-size draws: each a 2x2 average);
  //  - the screen's ground is the darkest cell (a per-channel min, folded on the GPU with "darken": no read-back), as
  //    everything the app puts on its ground (cards, words, Orbit, the swell's wave) is lighter than it;
  //  - the margins are that ground, and the edge cells, carried out, fade into it within FILL_FADE app px of the app.
  // On Today and in the class the edges are the ground, so the glass is exactly the screen's colour (the browser's own
  // decode). What crosses the edge (the wave, Orbit's hop) eases off softly instead of being smeared across the margin.
  // About 25 small draws a frame, all inside one work canvas: kept large so the browser holds it on the GPU (small
  // canvases stay in software, and drawing a GPU canvas into one forces a read-back each frame).
  const ctx2d = fill.getContext("2d");
  if (!ctx2d) return null;
  const fctx: CanvasRenderingContext2D = ctx2d;
  fill.width = Math.round(GLASS_LAYER.width); fill.height = Math.round(GLASS_LAYER.height);
  const FG = glassFillGrid(GLASS_LAYER, LOOP_PX);
  const canvasOf = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  // the work canvas's regions: the first half on the left, the smaller halves and the grid stacked beside it, 4 px apart
  // (every halving is exact, so a smooth draw samples only its own region)
  const GAP = 4;
  type Box = { x: number; y: number; w: number; h: number };
  const steps: Box[] = [];
  let wy = 0;
  FG.steps.forEach((st, i) => {
    if (i === 0) { steps.push({ x: 0, y: 0, ...st }); return; }
    steps.push({ x: FG.steps[0].w + GAP, y: wy, ...st }); wy += st.h + GAP;
  });
  const gridBox: Box = { x: FG.steps[0].w + GAP, y: wy + GAP, w: FG.grid.w, h: FG.grid.h };
  const cellBox = steps[steps.length - 1];
  const work = canvasOf(
    FG.steps[0].w + GAP + Math.max(FG.steps[1]?.w ?? 0, FG.grid.w) + GAP,
    Math.max(FG.steps[0].h, gridBox.y + gridBox.h + GAP),
  );
  const wctx = work.getContext("2d");
  // the fade: opaque on the app, falling to nothing FILL_FADE px out (sides: linear; corners: round)
  const mask = canvasOf(fill.width, fill.height);
  const mctx = mask?.getContext("2d") ?? null;
  if (mctx) {
    const k = fill.width / GLASS_LAYER.width, A = GLASS_LAYER.app, F = FILL_FADE * k;
    const x0 = A.x * k, y0 = A.y * k, x1 = (A.x + A.width) * k, y1 = (A.y + A.height) * k;
    mctx.fillStyle = "#000"; mctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const side = (gx0: number, gy0: number, gx1: number, gy1: number, rx: number, ry: number, rw: number, rh: number) => {
      const g = mctx.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g; mctx.fillRect(rx, ry, rw, rh);
    };
    side(x0, 0, x0 - F, 0, x0 - F, y0, F, y1 - y0); side(x1, 0, x1 + F, 0, x1, y0, F, y1 - y0);
    side(0, y0, 0, y0 - F, x0, y0 - F, x1 - x0, F); side(0, y1, 0, y1 + F, x0, y1, x1 - x0, F);
    for (const [cx, cy, sx, sy] of [[x0, y0, -1, -1], [x1, y0, 1, -1], [x0, y1, -1, 1], [x1, y1, 1, 1]] as const) {
      const g = mctx.createRadialGradient(cx, cy, 0, cx, cy, F); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g; mctx.fillRect(sx < 0 ? cx - F : cx, sy < 0 ? cy - F : cy, F, F);
    }
  }
  function paint(video: HTMLVideoElement) {
    if (!wctx || !work || !mask || video.readyState < 2) return;
    // the loop is opaque, so every draw below simply replaces what was there
    wctx.globalCompositeOperation = "source-over";
    wctx.imageSmoothingEnabled = true; wctx.imageSmoothingQuality = "low";   // bilinear at half size: a 2x2 average
    const v0 = steps[0];
    wctx.drawImage(video, 0, 0, video.videoWidth || LOOP_PX.width, video.videoHeight || LOOP_PX.height, v0.x, v0.y, v0.w, v0.h);
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1], b = steps[i];
      wctx.drawImage(work, a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h);
    }
    // the edge cells, carried out past the glass
    const c = cellBox, { left: L, top: T, right: R, bottom: B } = FG.pad, G = gridBox;
    wctx.imageSmoothingEnabled = false;
    wctx.drawImage(work, c.x, c.y, c.w, c.h, G.x + L, G.y + T, c.w, c.h);
    wctx.drawImage(work, G.x + L, G.y + T, 1, c.h, G.x, G.y + T, L, c.h);                       // the first column, left
    wctx.drawImage(work, G.x + L + c.w - 1, G.y + T, 1, c.h, G.x + L + c.w, G.y + T, R, c.h);   // the last, right
    wctx.drawImage(work, G.x, G.y + T, G.w, 1, G.x, G.y, G.w, T);                               // the top row, up
    wctx.drawImage(work, G.x, G.y + T + c.h - 1, G.w, 1, G.x, G.y + T + c.h, G.w, B);           // the bottom row, down
    // the ground: the darkest cell, folded to the cells' first by halving shifts (left, then up)
    wctx.globalCompositeOperation = "darken";
    for (let d = 1; d < c.w; d *= 2) wctx.drawImage(work, c.x + d, c.y, c.w - d, c.h, c.x, c.y, c.w - d, c.h);
    for (let d = 1; d < c.h; d *= 2) wctx.drawImage(work, c.x, c.y + d, 1, c.h - d, c.x, c.y, 1, c.h - d);
    wctx.globalCompositeOperation = "source-over";
    // drawn up smoothly, kept only near the app, over the ground
    const kx = fill.width / GLASS_LAYER.width, ky = fill.height / GLASS_LAYER.height;
    fctx.imageSmoothingEnabled = true; fctx.imageSmoothingQuality = "high";
    fctx.globalCompositeOperation = "copy";
    fctx.drawImage(work, G.x, G.y, G.w, G.h, FG.at.x * kx, FG.at.y * ky, G.w * FG.cw * kx, G.h * FG.ch * ky);
    fctx.globalCompositeOperation = "destination-in"; fctx.drawImage(mask, 0, 0);
    fctx.imageSmoothingEnabled = false;
    fctx.globalCompositeOperation = "destination-over"; fctx.drawImage(work, c.x, c.y, 1, 1, 0, 0, fill.width, fill.height);
    fctx.globalCompositeOperation = "source-over";
  }
  return { paint };
}
