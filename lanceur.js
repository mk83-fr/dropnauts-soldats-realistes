// Version du mod : changer ce numéro force le navigateur à recharger les fichiers.
const VERSION = "1.2.0-" + Date.now();

export default async function setup(api) {
  const mod = await import(new URL("./soldats.js?v=" + VERSION, import.meta.url).href);
  return mod.default(api);
}
