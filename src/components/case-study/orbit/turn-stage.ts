import * as THREE from "three";
import { PHONE } from "./phone-geometry";
import { createPhone, phoneMaterials } from "./phone3d";

/* The Solution's phone in the round (phone-turn.ts says where it is). Its face is the page's own flat phone (phone-mock.tsx),
   turned in CSS: at rest that is all there is to see, so nothing changes hands when a turn begins or ends. This draws what the
   flat one hasn't got, its edge, its keys and its back, on a canvas right behind it: one perspective, one centre, one angle.
   Loaded only when the section is near (three.js is in this file). */

/** The camera's distance, in heights of the phone: near enough to feel the turn, far enough not to bend it. */
const FAR = 2.6;
/** The flat phone's own metal and black (orbit.css .pm), in the round. */
function materials() {
  const M = phoneMaterials();
  M.body.color = new THREE.Color(0x3a2a20); M.body.roughness = 0.62; M.body.metalness = 0.2; M.body.clearcoat = 0.12; M.body.clearcoatRoughness = 0.5;
  M.rim.color = new THREE.Color(0x514239); M.rim.roughness = 0.34; M.rim.metalness = 0.8;
  return M;
}

export type TurnStage = {
  /** The flat phone's size in CSS px, and the canvas's room round it. */
  size(width: number, height: number, room: { width: number; height: number }): void;
  draw(p: { yaw: number; pitch: number; scale: number }): void;
  prepare(): Promise<void>;
  onLost(cb: () => void): void;
  dispose(): void;
};

export function createTurnStage(canvas: HTMLCanvasElement, face: HTMLElement, aspect: number): TurnStage {
  // the camera works in the page's px, so it has to know the size before it is made; a new size only moves the phone nearer
  const box = face.getBoundingClientRect(), distance = Math.max(700, Math.round((face.offsetHeight || box.height) * FAR));
  const phone = createPhone(canvas, { reduceMotion: false, shadow: false, height: PHONE.width / aspect, bevel: 1.2, distance, materials: materials(), front: true });
  let k = 1;
  return {
    size(width, height, room) { k = width / PHONE.width; phone.setSize(room.width, room.height); },
    draw({ yaw, pitch, scale }) {
      phone.setPose({ yaw, pitch, roll: 0, x: 0, y: 0, scale: k * scale });
      phone.render();
      const half = (PHONE.depth / 2) * k * scale;
      face.style.transform = yaw % 360 === 0 && pitch === 0 && scale === 1 ? "none"
        : `perspective(${distance}px) translateZ(${-half}px) rotateX(${-pitch}deg) rotateY(${yaw % 360}deg) translateZ(${half}px) scale(${scale})`;
    },
    prepare: () => phone.prepare(),
    onLost: (cb) => phone.onContextLost(cb),
    dispose() { phone.dispose(); face.style.transform = ""; },
  };
}
