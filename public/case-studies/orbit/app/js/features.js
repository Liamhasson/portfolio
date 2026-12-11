// Loads and installs each feature module on its own, so one broken feature (even one that fails
// to load, e.g. a top-level error on iPhone) can't stop Orbit or the others.
export async function installFeatures(modules, ctx, log = msg => console.warn(msg)) {
  const installed = [];
  for (const m of modules) {
    try {
      const mod = m.load ? await m.load() : m;
      mod.install(ctx);
      installed.push(m.name);
    } catch (e) {
      log(`Orbit: feature "${m.name}" failed: ${e && e.message}`);
    }
  }
  return installed;
}
