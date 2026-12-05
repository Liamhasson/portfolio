// The capture scripts record the preview's branch-alias URL, which moves when that branch is pushed. Before recording,
// check that the preview still serves the snapshot's commit (2cd7e37; be63093 until the slower swell, 5 Dec): js/flow.js,
// js/orbit.js and the swell's own files (all 2cd7e37 changed in the snapshot) must be byte-identical to the same files at
// that commit in the Orbit repo (read only: `git show`, never a change there). If the Orbit repo is not on this machine,
// the snapshot copy in public/case-studies/orbit/app (that same commit) stands in.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

export const SNAPSHOT_COMMIT = "2cd7e3702466988d7ad778c3df8b6fc877de6ce7";
const ORBIT_REPO = process.env.ORBIT_REPO ?? `${process.env.HOME}/Documents/Case studies assets/My AI Agent/products/orbit/build`;
const FILES = ["js/flow.js", "js/orbit.js", "js/dive.js", "js/dive-player.js", "js/swell-wave.js"];

function pinned(file) {
  try {
    return { text: execFileSync("git", ["-C", ORBIT_REPO, "show", `${SNAPSHOT_COMMIT}:${file}`], { encoding: "utf8", maxBuffer: 64 << 20 }), from: `Orbit repo @ ${SNAPSHOT_COMMIT.slice(0, 7)}` };
  } catch {
    return { text: fs.readFileSync(`public/case-studies/orbit/app/${file}`, "utf8"), from: "the snapshot in public/case-studies/orbit/app" };
  }
}

export async function assertPinned(previewUrl) {
  for (const file of FILES) {
    const res = await fetch(`${previewUrl}/${file}`);
    if (!res.ok) throw new Error(`The preview did not serve ${file} (HTTP ${res.status}). Nothing was recorded.`);
    const live = await res.text();
    const want = pinned(file);
    if (live !== want.text) throw new Error(`The preview's ${file} is not the snapshot's commit (${SNAPSHOT_COMMIT.slice(0, 7)}): it differs from ${want.from}. The branch has moved on; recording now would change the case study's media. Nothing was recorded.`);
  }
  console.log(`preview matches the snapshot commit ${SNAPSHOT_COMMIT.slice(0, 7)} (${FILES.join(", ")})`);
}
