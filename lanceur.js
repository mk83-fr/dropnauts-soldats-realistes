// Version du mod : changer ce numéro force le navigateur à recharger les fichiers.
const VERSION = "1.8.0-" + Date.now();

export default async function setup(api) {
  const mod = await import(new URL("./soldats.js?v=" + VERSION, import.meta.url).href);
  const etat = mod.default(api);
  // civils et colons : personnages 3D animés (modèles Quaternius, CC0)
  try { const civ = await import(new URL("./civils.js?v=" + VERSION, import.meta.url).href); civ.default(new URL("./", import.meta.url).href); } catch (err) { console.warn("[civils]", err); }
  return etat;
}
