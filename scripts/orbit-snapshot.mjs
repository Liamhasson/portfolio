// The Orbit app's character page and engine, as files the portfolio serves at /case-studies/orbit/app/
// (spec docs/superpowers/specs/2026-12-05-orbit-case-study-design.md §7). Always from a named commit of the Orbit repo
// (git archive: what that commit holds, never its working folder), so work going on there never changes the portfolio.
// Only what character.html and the engine need: no app state, no service worker, no manifest.
// Run by hand when the character is somewhere Liam is happy with:
//   node scripts/orbit-snapshot.mjs [ref=HEAD]        (ORBIT_REPO: the repo, default below; it is only read)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";

const REPO = process.env.ORBIT_REPO ?? join(homedir(), "Documents/Case studies assets/My AI Agent/products/orbit/build");
const OUT = "public/case-studies/orbit/app";
const PATHS = ["character.html", "js", "styles.css", "icons"];
const ref = process.argv[2] ?? "HEAD";
const git = (...args) => execFileSync("git", ["-C", REPO, ...args], { encoding: "utf8" }).trim();

let commit;
try {
  commit = git("rev-parse", "--verify", "--quiet", `${ref}^{commit}`);
} catch {
  console.error(`not a commit in ${REPO}: ${ref}`);
  process.exit(1);
}
const subject = git("log", "-1", "--format=%s", commit);
const date = git("log", "-1", "--format=%cI", commit);

const tmp = mkdtempSync(join(tmpdir(), "orbit-app-"));
try {
  const tar = join(tmp, "app.tar");
  git("archive", "--format=tar", "-o", tar, commit, ...PATHS);
  const next = join(tmp, "app");
  mkdirSync(next);
  execFileSync("tar", ["-x", "-f", tar, "-C", next]);
  if (!existsSync(join(next, "character.html"))) throw new Error(`no character.html at ${commit}`);

  const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
  const files = walk(next);
  const bytes = files.reduce((a, f) => a + statSync(f).size, 0);
  writeFileSync(join(next, "SNAPSHOT.txt"), `${commit}\n${subject}\n${date}\nLiamhasson/orbit (studio/learning-app): ${PATHS.join(", ")}\n`);

  // only now replace the old snapshot: a failure above leaves it as it was
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(dirname(OUT), { recursive: true });
  renameSync(next, OUT);
  console.log(`snapshot of ${commit.slice(0, 7)} "${subject}" (${date}): ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB -> ${OUT}`);
} catch (e) {
  console.error(String(e.message ?? e));
  process.exitCode = 1;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
