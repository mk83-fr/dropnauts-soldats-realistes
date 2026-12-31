// Le Vestiaire : un bâtiment (un seul par site) ; un clic dessus ouvre le menu qui habille les soldats, type par type.
import { squelette, poserHaut, PALETTE, DIM } from "./soldat.js?v=1.5.3";
import { UNIFORMES, CAMOS, fiche, idTenue, EMPLACEMENTS, ROLES, permis, choixPour, valider, TAILLE, BANDE, motif, paletteDe } from "./tenues.js?v=1.5.3";
import { morceaux, fabriquer } from "./realiste.js?v=1.5.3";

export const KIND = "mickael.soldats:vestiaire";
const CLE = "soldatsRealistes.tenues";
const francais = () => { try { return (JSON.parse(localStorage.getItem("megaship.settings") || "{}").gameplay?.language || navigator.language || "en").startsWith("fr"); } catch (_) { return false; } };
const EN = {
  "Vestiaire": "Locker room", "Uniforme": "Uniform", "Équipement": "Gear", "Face / dos": "Front / back", "Même uniforme pour tous": "Same uniform for all", "Équipement prévu": "Default gear", "Fermer": "Close", "Glisser pour tourner, molette pour zoomer": "Drag to turn, wheel to zoom", "précédent": "previous", "suivant": "next",
  "Vert olive d'origine": "Original olive green", "États-Unis": "United States", "Camouflage multi-environnement": "Multi-terrain camouflage", "Camouflage Centre-Europe": "Central Europe camouflage", "Allemagne": "Germany", "Royaume-Uni": "United Kingdom", "Camouflage à coups de pinceau": "Brush-stroke camouflage",
  "Tenues complètes": "Full outfits", "Uniformes": "Uniforms", "Filet complet": "Full ghillie", "Veste de filet": "Ghillie jacket", "Camouflage": "Camouflage", "D'origine": "Original", "Forêt": "Forest", "Jungle": "Jungle", "Désert": "Desert", "Neige": "Snow", "Ville": "Urban", "Nuit": "Night", "Cape légère": "Light cape", "Sapeur d'assaut": "Assault sapper", "Démolition": "Demolition", "Dépanneur de blindés": "Armour recovery", "Casque d'équipage de blindé": "Tank crew helmet", "Ceinture à outils": "Tool belt", "Tireur d'élite": "Sniper", "Démineur": "Bomb disposal", "Forces spéciales": "Special forces", "Protection chimique": "Chemical protection", "Hiver": "Winter",
  "Visage": "Face", "Ceinture": "Belt", "Visage nu": "Bare face", "Cagoule": "Balaclava", "Foulard tête de mort": "Skull scarf", "Foulard": "Scarf", "Masque à gaz": "Gas mask", "Lunettes de soleil": "Sunglasses", "Barbe": "Beard", "Peinture de camouflage": "Face paint",
  "Ceinture simple": "Plain belt", "Pistolet à l'étui": "Holstered pistol", "Couteau": "Knife", "Grenades": "Grenades", "Gourde": "Canteen", "Sacoches de chargeurs": "Magazine pouches", "Pistolet, couteau, grenades": "Pistol, knife, grenades",
  "Bonnet": "Beanie", "Capuche": "Hood", "Voile de filet": "Ghillie veil", "Casque de démineur": "Bomb disposal helmet", "Bouteilles d'air": "Air tanks", "Sans gilet": "No vest",
  "Coiffe": "Headgear", "Sac": "Backpack", "Gilet": "Vest", "Épaulières": "Shoulder pads", "Insigne": "Patch",
  "Casque": "Helmet", "Casque, masque relevé": "Helmet, goggles up", "Casque, masque baissé": "Helmet, goggles down", "Casque et écouteurs": "Helmet and headset", "Vision nocturne relevée": "Night vision up", "Vision nocturne baissée": "Night vision down", "Béret": "Beret", "Chapeau de brousse": "Boonie hat", "Casquette": "Cap",
  "Sac d'assaut": "Assault pack", "Sac de soins": "Medical pack", "Sac du génie et outils": "Engineer pack and tools", "Caisson à munitions": "Ammo box", "Radio à grande antenne": "Long-antenna radio", "Sac d'éclaireur et cape": "Scout pack and cape", "Sans sac": "No backpack",
  "Gilet standard": "Standard vest", "Harnais léger": "Light harness", "Gilet lourd": "Heavy vest", "Sans": "None", "Drapeau du pays": "National flag", "Brassard médical": "Medical armband", "Brassard de chef": "Leader armband", "Sans insigne": "No patch",
  "Chef d'escouade": "Squad leader", "Médecin": "Medic", "Génie": "Engineer", "Mitrailleur": "Gunner", "Éclaireur": "Recon", "Fusilier": "Rifleman", "Grenadier": "Grenadier",
  "un seul par site ; cliquez dessus pour choisir l'uniforme et l'équipement de chaque type de soldat": "one per site; click it to choose the uniform and gear of each soldier type",
};

// ---------------------------------------------------------------- modèle 3D (recette du jeu) : abri ouvert vers l'avant (x)
function recette() {
  const p = [], b = (tile, w, h, d, x, y, z, o) => p.push({ op: "box", tile, w, h, d, x, y, z, ...o }), c = (tile, r, h, x, y, z, o) => p.push({ op: "cyl", tile, r, h, x, y, z, seg: 10, ...o });
  // toit sur la moitié arrière seulement : vues d'en haut, les tenues et les casiers restent visibles
  b("dalle", 4.1, 0.14, 6.6, 0.25, 0, 0); b("tole", 0.12, 2.5, 6.4, -1.6, 0.14, 0);
  for (const s of [-1, 1]) { b("tole", 1.45, 2.5, 0.12, -0.88, 0.14, s * 3.14); b("tole", 1.55, 1.0, 0.12, 0.72, 0.14, s * 3.14); b("cadre", 1.6, 0.06, 0.18, 0.72, 1.14, s * 3.14); }
  b("toit", 1.75, 0.1, 6.7, -0.88, 2.64, 0); b("filet", 1.5, 0.05, 6.3, -0.9, 2.74, 0); b("filet", 0.05, 0.3, 6.5, 0.02, 2.4, 0, { rz: 0.12 });
  for (const z of [-3.1, -1.05, 1.05, 3.1]) b("cadre", 0.1, 2.5, 0.1, -0.12, 0.14, z);
  b("bois", 0.5, 0.05, 6, -1.28, 2.02, 0); c("cadre", 0.025, 6, -1.12, 1.72, 0, { rx: 1.5708, center: 1 });
  for (let i = 0; i < 7; i++) {
    const z = -2.4 + i * 0.8, t = ["camoA", "camoB", "camoC"][i % 3];
    p.push({ op: "sphere", tile: t, r: 0.16, x: -1.28, y: 2.1, z, sy: 0.85 }); c(t, 0.165, 0.04, -1.28, 2.07, z);           // casque
    b("cadre", 0.03, 0.12, 0.03, -1.12, 1.6, z); b(t, 0.2, 0.62, 0.4, -1.12, 1.0, z); for (const s of [-1, 1]) b(t, 0.12, 0.55, 0.11, -1.12, 1.04, z + s * 0.25, { rx: s * -0.1 }); b(i % 2 ? "gilet" : t, 0.24, 0.34, 0.34, -1.12, 1.24, z);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -0.95 + i * 0.56; b("casier", 0.53, i > 1 ? 1.0 : 1.9, 0.5, x, 0.14, s * 2.8); b("cadre", 0.03, 0.12, 0.03, x + 0.18, i > 1 ? 0.6 : 1.05, s * 2.54); for (const y of i > 1 ? [0.9, 0.97] : [1.65, 1.72, 1.79]) b("noir", 0.24, 0.02, 0.01, x, y, s * 2.545); }
  b("bois", 0.42, 0.07, 2.6, 0.75, 0.5, 0); for (const z of [-1.1, 0, 1.1]) b("cadre", 0.34, 0.36, 0.07, 0.75, 0.14, z);
  for (const [z, t] of [[-0.8, "camoB"], [0.7, "gilet"]]) b(t, 0.26, 0.36, 0.32, 0.75, 0.57, z); for (const z of [-0.1, 0.12]) b("noir", 0.27, 0.12, 0.1, 0.75, 0.57, z);
  b("noir", 0.03, 1.5, 0.7, -0.3, 0.4, -2.52); b("miroir", 0.02, 1.4, 0.6, -0.28, 0.45, -2.5);
  b("panneau", 0.08, 0.6, 2.6, 0.06, 2.72, 0); for (const z of [-0.9, 0.9]) b("cadre", 0.06, 0.4, 0.06, 0, 2.6, z);
  // enseigne : une veste et un liseré, lisibles de loin dans toutes les langues
  b("clair", 0.03, 0.36, 0.3, 0.11, 2.82, 0); for (const s of [-1, 1]) b("clair", 0.03, 0.15, 0.22, 0.11, 3.03, s * 0.24, { rx: s * -0.35 }); b("noir", 0.04, 0.3, 0.02, 0.115, 2.84, 0); for (const s of [-1, 1]) b("or", 0.03, 0.05, 0.55, 0.11, 2.95, s * 0.85);
  for (const z of [-1.6, 1.6]) { b("noir", 0.2, 0.05, 0.9, -0.6, 2.58, z); b("clair", 0.14, 0.02, 0.8, -0.6, 2.565, z); }
  // même échelle que les bâtiments du jeu (5 × 8 m, toit à 3,3 m)
  for (const q of p) for (const k of ["w", "h", "d", "r", "x", "y", "z"]) if (q[k]) q[k] = +(q[k] * 1.2).toFixed(3);
  const camo = (fond, l) => ({ color: fond, fx: [["fill", fond], ...l.flatMap(([hex, n, g]) => Array.from({ length: n }, (_, i) => { const a = Math.abs(Math.sin(i * 12.9 + g) * 43758.5) % 1, e = Math.abs(Math.sin(i * 78.2 + g) * 12543.1) % 1; return ["rect", Math.round(a * 230) - 20, Math.round(e * 236) - 10, 30 + Math.round(e * 60), 12 + Math.round(a * 22), hex]; })), ["mottle", 0.1], ["grime", 0.25, 0.2]], mat: "cloth" });
  const peint = (color, fx = []) => ({ color, fx: [["fill", color], ["mottle", 0.12], ...fx, ["edges", 8, 0.35], ["grime", 0.35, 0.3]], mat: "painted" });
  // taille exacte du modèle : sans elle, le jeu le ramène à 2 m
  return { id: KIND, bbox: [4.93, 4, 8.06], parts: p, tiles: {
    dalle: peint(0x6a6c68, [["panels", 2, 3, "rgba(0,0,0,0.35)", 3]]), tole: peint(0x5e6850, [["panels", 14, 1, "rgba(0,0,0,0.3)", 5], ["rust", 0.12, 0x6e3e26, 20]]), toit: peint(0x4c5444, [["panels", 10, 1, "rgba(0,0,0,0.35)", 5]]), cadre: { ...peint(0x30353a), mat: "metal" },
    bois: { ...peint(0x7d6646, [["panels", 1, 6, "rgba(40,25,10,0.45)", 2]]), mat: "cloth" }, casier: peint(0x5b6c73), noir: peint(0x202326), gilet: { ...peint(0x7c6d4e), mat: "cloth" },
    miroir: { color: 0x9fb4bb, fx: [["fill", 0x9fb4bb], ["rect", 40, 0, 50, 256, "rgba(255,255,255,0.25)"]], mat: "glass" },
panneau: peint(0x2a322f), clair: { color: 0xe8e2cd, fx: [["fill", 0xe8e2cd]] }, or: { color: 0xd1a65a, fx: [["fill", 0xd1a65a]] },
    camoA: camo(0xa9986f, [[0x59683f, 9, 1], [0x67482f, 6, 2], [0x20211d, 4, 3]]), camoB: camo(0xa59672, [[0x7f7b57, 10, 4], [0x67704a, 8, 5], [0x6e5740, 6, 6]]), camoC: camo(0x858a63, [[0x566a3c, 12, 7], [0x33452b, 9, 8], [0x6a432f, 6, 9]]),
    filet: camo(0x5d6448, [[0x454a36, 14, 10], [0x7a7a55, 8, 11], [0x3a3626, 6, 12]]) } };
}

const STYLE = `#srv{position:fixed;inset:0;margin:auto;width:min(1120px,94vw);height:min(700px,88vh);z-index:99999;display:flex;flex-direction:column;background:#1e2623;color:#ecebe2;font:16px/1.35 Barlow,"Segoe UI",sans-serif;border:1px solid #47544e;box-shadow:0 18px 60px #000a;user-select:none}
#srv *{box-sizing:border-box;min-width:0}#srv button{font:inherit;color:inherit;background:#29332f;border:0;border-radius:4px;min-height:40px;padding:5px 11px;cursor:pointer;text-align:left}#srv button:hover{background:#34403b}#srv button:focus-visible{outline:2px solid #d9ae60;outline-offset:1px}#srv button[aria-pressed=true]{background:#d9ae60;color:#1a1710}
#srv header{display:flex;align-items:center;gap:16px;padding:8px 8px 8px 18px;background:#151b19}#srv h2,#srv h3{font-family:"Barlow Condensed",Barlow,sans-serif;font-weight:600;line-height:1.1;margin:0}#srv h2{font-size:28px;flex:1}#srv h3{font-size:20px;margin-bottom:7px}
#srv .cor{flex:1;min-height:0;display:grid;grid-template-columns:172px minmax(0,1fr) 320px}#srv .rol{padding:14px;display:flex;flex-direction:column;gap:6px;overflow:auto;background:#151b19}
#srv .sc{position:relative;background:radial-gradient(ellipse at 50% 80%,#62716a 0,#3c4843 45%,#252e2a 100%);overflow:hidden}#srv canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}#srv .nom{position:absolute;left:16px;top:12px;pointer-events:none;text-shadow:0 1px 5px #000a}#srv .nom b{display:block;font:600 26px/1.05 "Barlow Condensed",Barlow,sans-serif}#srv .bas{position:absolute;left:14px;right:14px;bottom:12px;display:flex;flex-wrap:wrap;gap:7px;align-items:center}#srv .bas button{background:#151b19e0}#srv .bas small{color:#cfd6cd;text-shadow:0 1px 4px #000}
#srv .reg{padding:14px;overflow:auto}#srv .un{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:13px}#srv .un button{display:grid;grid-template-columns:32px 1fr;gap:8px;align-items:center;padding:5px;line-height:1.1}#srv .un i{width:32px;height:32px;border-radius:2px;background-size:cover}#srv .un b{font-weight:500}
#srv .sl{display:grid;grid-template-columns:82px 40px 1fr 40px;align-items:center;gap:4px;margin-bottom:5px}#srv .sl span{color:#b3bcb3}#srv .sl button{padding:0;text-align:center;font-size:20px}#srv .sl output{background:#151b19;min-height:40px;display:grid;place-items:center;text-align:center;border-radius:4px;padding:2px 5px;line-height:1.1}`;

export function installer(api, etat, acces, noter) {
  const FR = francais(), t = (s) => (FR ? s : EN[s] || s);
  // réglages gardés d'une partie à l'autre
  try { const s = JSON.parse(localStorage.getItem(CLE) || "{}"); for (const r in ROLES) if (s[r]) etat.tenues[r] = valider(s[r], r); } catch (_) {}
  const enregistrer = () => { try { localStorage.setItem(CLE, JSON.stringify(etat.tenues)); } catch (_) {} etat.rhabiller(); };
  try {
    api.registerRecipe(KIND, recette());
    api.patchTable({ table: "BUILDABLES", add: { [KIND]: { name: t("Vestiaire"), cost: 30, size: [5, 8], time: 12, hp: 220, nav: 1, max: 1, cat: "defence", dock: "defence", group: "positions", prop: KIND, info: t("un seul par site ; cliquez dessus pour choisir l'uniforme et l'équipement de chaque type de soldat") } } });
  } catch (err) { noter(err); }

  // ---------------------------------------------------------- aperçu 3D : rendu dans une image avec le moteur du jeu
  let A = null;
  function atelier(g) {
    const C = acces.classes(); if (!C) return null; if (A && A.C === C) return A;
    let RT = g.sun?.shadow?.map?.constructor || null; const vus = new Set(), chercher = (o, n) => { if (RT || !o || typeof o !== "object" || vus.has(o) || n > 3) return; vus.add(o); if (o.isWebGLRenderTarget) { RT = o.constructor; return; } for (const k in o) { try { chercher(o[k], n + 1); } catch (_) {} } };
    if (!RT) chercher(g.pr, 0); if (!RT || !g.pr?.renderer) return null;
    const Sc = g.scene.constructor, sc = new Sc(), amb = g.scene.children.find((o) => o.isHemisphereLight || o.isAmbientLight);
    if (amb) { const a = amb.clone(); a.intensity = 2.1; a.color?.setHex(0xe8eef4); a.groundColor?.setHex(0x4a4a3e); sc.add(a); }
    for (const [i, c, x, y, z] of [[2.7, 0xfff1d8, 4, 6, 3], [1.1, 0x9fb4c8, -4, 2, -3]]) { const d = g.sun.clone(); d.intensity = i; d.color.setHex(c); d.position.set(x, y, z); d.castShadow = false; sc.add(d); if (d.target) { d.target.position.set(0, 0.9, 0); sc.add(d.target); } }
    let Mesh = C.Lot; for (let K = C.Lot; K; K = Object.getPrototypeOf(K)) { try { const o = new K(C.bras.im.geometry, C.materiau, 1); if (o.isMesh && !o.isInstancedMesh) { Mesh = K; break; } } catch (_) { break; } }
    const cam = g.pr.camera.clone(); cam.clearViewOffset?.(); cam.updateProjectionMatrix = () => {}; if (cam.layers) cam.layers.enableAll?.();
    return (A = { C, RT, sc, cam, Mesh, geo: new Map(), rt: null });
  }
  function mannequin(a, te) {
    const id = idTenue(te), U = fiche(id), P = paletteDe(PALETTE, U), mt = acces.materiau(id), camo = mt !== a.C.materiau; if (!camo) for (const k in P) if (P[k] === "M") P[k] = PALETTE[k];
    const forme = (k) => { const c = id + camo + k; let g = a.geo.get(c); if (g === undefined) a.geo.set(c, (g = fabriquer(a.C, k, 0, P, U, camo))); return g; };
    if (a.geo.size > 160) { for (const g of a.geo.values()) g?.dispose(); a.geo.clear(); }
    const gr = new a.C.Group(), { os } = squelette(a.C), lieux = { ...os };
    poserHaut(os, [[0.1, -0.02, 0.27], [0.1, -0.02, -0.27]], { regard: 0.1 });
    os.racine.matrixAutoUpdate = true; os.racine.position.y = DIM.hanche; gr.add(os.racine);
    for (const [s, k] of [[1, "D"], [-1, "G"]]) {
      const h = (lieux["cuisse" + k] = new a.C.Group()); h.position.set(0, DIM.hanche, s * 0.092); h.rotation.set(s * -0.05, s * -0.12, s > 0 ? 0.13 : -0.1);
      const b = (lieux["tibia" + k] = new a.C.Group()); b.position.y = -DIM.cuisse; b.rotation.z = s > 0 ? -0.16 : -0.06; h.add(b);
      const p = (lieux["pied" + k] = new a.C.Group()); p.position.y = -DIM.tibia; p.rotation.set(s * 0.05, s * -0.12, s > 0 ? 0.03 : 0.16); b.add(p); gr.add(h);
    }
    for (const m of morceaux(te)) { const g = forme(m.cle); if (g) lieux[m.os].add(new a.Mesh(g, mt)); }
    return gr;
  }
  const SRGB = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const e = i / 255; SRGB[i] = Math.round(255 * (e <= 0.0031308 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - 0.055)); }
  function rendre(g, cv, te, vue) {
    const a = atelier(g); if (!a) return; const R = g.pr.renderer, w = cv.width, h = cv.height;
    const cle = JSON.stringify(te); if (a.cle !== cle) { if (a.mod) a.sc.remove(a.mod); a.mod = mannequin(a, te); a.sc.add(a.mod); a.cle = cle; }
    if (!a.rt || a.rt.width !== w || a.rt.height !== h) { a.rt?.dispose(); a.rt = new a.RT(w, h, { depthBuffer: true, samples: 4 }); a.px = new Uint8Array(w * h * 4); a.img = new ImageData(w, h); }
    const fv = 0.24, haut = vue.zoom * 2.55, d = haut / 2 / fv, n = 0.2, f = 40, cam = a.cam, q = (n * fv * w) / h, m = n * fv;
    cam.projectionMatrix.set(n / q, 0, 0, 0, 0, n / m, 0, 0, 0, 0, -(f + n) / (f - n), (-2 * f * n) / (f - n), 0, 0, -1, 0); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    // regard placé à la main : la caméra du jeu peut être d'un autre type
    const cy = 0.86 + (1 - vue.zoom) * 0.7, el = 0.14; cam.position.set(d * Math.cos(el), cy + d * Math.sin(el), 0); cam.rotation.order = "YXZ"; cam.rotation.set(-el, Math.PI / 2, 0); cam.scale.set(1, 1, 1);
    a.mod.rotation.y = vue.yaw;
    const rt0 = R.getRenderTarget(), ac = R.autoClear, cc = R.getClearColor(new g.sun.color.constructor()), ca = R.getClearAlpha();
    try { R.setRenderTarget(a.rt); R.setClearColor(0, 0); R.autoClear = true; R.clear(); R.render(a.sc, cam); R.readRenderTargetPixels(a.rt, 0, 0, w, h, a.px); } finally { R.setRenderTarget(rt0); R.autoClear = ac; R.setClearColor(cc, ca); }
    const D = a.img.data, px = a.px; for (let y = 0; y < h; y++) for (let x = 0, i = (h - 1 - y) * w * 4, j = y * w * 4; x < w; x++, i += 4, j += 4) { const al = px[i + 3], k = al ? 255 / al : 0; D[j] = SRGB[Math.min(255, px[i] * k) | 0]; D[j + 1] = SRGB[Math.min(255, px[i + 1] * k) | 0]; D[j + 2] = SRGB[Math.min(255, px[i + 2] * k) | 0]; D[j + 3] = al; }
    cv.getContext("2d").putImageData(a.img, 0, 0);
  }

  // ---------------------------------------------------------- menu
  let P = null; const R = Object.keys(ROLES), vignettes = {};
  function vignette(u, U = UNIFORMES[u]) {
    if (vignettes[u]) return vignettes[u]; if (!U.motif) return (vignettes[u] = "background:#" + (U.c.treillis || 0x5d6448).toString(16).padStart(6, "0"));
    const o = document.createElement("canvas"), c = document.createElement("canvas"); o.width = o.height = TAILLE; o.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(motif(U.motif)), TAILLE, TAILLE), 0, 0);
    c.width = 168; c.height = 108; c.getContext("2d").drawImage(o, 0, BANDE, 280, 180, 0, 0, 168, 108); return (vignettes[u] = `background-image:url(${c.toDataURL()})`);
  }
  const tenue = (r) => ({ uniforme: "dropnauts", ...ROLES[r].t, ...etat.tenues[r] });
  function fermer() { if (!P) return; cancelAnimationFrame(P.raf); window.removeEventListener("keydown", touche, true); P.el.remove(); P = null; }
  function touche(e) { if (P && e.key === "Escape") { e.stopPropagation(); e.preventDefault(); fermer(); } }
  const redessiner = () => { if (P && !P.raf) P.raf = requestAnimationFrame(tourner); };
  function tourner() {
    if (!P) return; P.raf = 0; const v = P.vue, e = v.vise - v.yaw; v.yaw = Math.abs(e) < 0.01 ? v.vise : v.yaw + e * 0.2;
    try { const g = window.__game, r = P.cv.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); if (P.cv.width !== w || P.cv.height !== h) { P.cv.width = w; P.cv.height = h; } if (g) rendre(g, P.cv, tenue(P.role), v); } catch (err) { noter(err); return; }
    if (v.yaw !== v.vise) redessiner();
  }
  function maj() {
    const te = tenue(P.role), q = (s) => P.el.querySelectorAll(s);
    P.el.querySelector(".nom").innerHTML = `<b>${t(ROLES[P.role].nom)}</b>${t(UNIFORMES[te.uniforme].nom)}${CAMOS[te.camo]?.motif ? ", " + t(CAMOS[te.camo].nom).toLowerCase() : ""}`; for (const b of q("[data-c]")) b.setAttribute("aria-pressed", b.dataset.c === (te.camo || "origine"));
    for (const b of q("[data-r]")) b.setAttribute("aria-pressed", b.dataset.r === P.role); for (const b of q("[data-u]")) { b.setAttribute("aria-pressed", b.dataset.u === te.uniforme); b.style.display = permis(UNIFORMES[b.dataset.u], P.role) ? "" : "none"; }
    for (const o of q("output")) o.textContent = t(EMPLACEMENTS[o.dataset.o].choix[te[o.dataset.o]].nom);
    redessiner();
  }
  // une tenue complète pose aussi tout l'équipement ; revenir à un uniforme simple rend l'équipement du rôle
  function habiller(r, u) { if (!permis(UNIFORMES[u], r)) return; const a = UNIFORMES[tenue(r).uniforme]?.complet, n = UNIFORMES[u].complet, camo = (n && etat.tenues[r]?.camo) || "origine"; etat.tenues[r] = n ? { uniforme: u, camo, ...n } : a ? { uniforme: u, camo } : { ...etat.tenues[r], uniforme: u, camo }; }
  function clic(e) {
    const b = e.target.closest("button"); if (!b || !P) return; const d = b.dataset, te = tenue(P.role); try { window.__game?.sound?.click?.(); } catch (_) {}
    if (d.x) return fermer();
    if (d.r) P.role = d.r;
    else if (d.u) habiller(P.role, d.u);
    else if (d.c) (etat.tenues[P.role] ||= {}).camo = d.c;
    else if (d.s) { const l = choixPour(d.s, P.role); (etat.tenues[P.role] ||= {})[d.s] = l[(l.indexOf(te[d.s]) + +d.d + l.length) % l.length]; if (d.s === "sac") P.vue.vise = Math.PI - 0.6; else if (d.s !== "epaules") P.vue.vise = -0.6; }
    else if (d.a === "dos") P.vue.vise += Math.PI;
    else if (d.a === "tous") for (const r of R) { if (r !== P.role) habiller(r, te.uniforme); (etat.tenues[r] ||= {}).camo = te.camo || "origine"; }
    else if (d.a === "prevu") etat.tenues[P.role] = { uniforme: te.uniforme, camo: te.camo || "origine", ...UNIFORMES[te.uniforme].complet };
    if (d.u || d.s || d.c || d.a === "tous" || d.a === "prevu") enregistrer();
    maj();
  }
  function ouvrir() {
    if (P) return;
    if (!document.getElementById("srv-style")) { const s = document.createElement("style"); s.id = "srv-style"; s.textContent = STYLE; document.head.append(s); }
    const el = document.createElement("div"); el.id = "srv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", t("Vestiaire"));
    el.innerHTML = `<header><h2>${t("Vestiaire")}</h2><button data-x="1">${t("Fermer")}</button></header><div class="cor"><div class="rol">${R.map((r) => `<button data-r="${r}">${t(ROLES[r].nom)}</button>`).join("")}</div>
<div class="sc"><canvas></canvas><div class="nom"></div><div class="bas"><button data-a="dos">${t("Face / dos")}</button><button data-a="tous">${t("Même uniforme pour tous")}</button><button data-a="prevu">${t("Équipement prévu")}</button><small>${t("Glisser pour tourner, molette pour zoomer")}</small></div></div>
<div class="reg">${[["Tenues complètes", true], ["Uniformes", false]].map(([n, c]) => `<h3>${t(n)}</h3><div class="un">${Object.entries(UNIFORMES).filter(([, u]) => !!u.complet === c).map(([k, u]) => `<button data-u="${k}"><i style="${vignette(k)}"></i><b>${t(u.nom)}</b></button>`).join("")}</div>`).join("")}<h3>${t("Camouflage")}</h3><div class="un">${Object.entries(CAMOS).map(([k, c]) => `<button data-c="${k}"><i style="${c.motif ? vignette("@" + k, c) : "background:#29332f;border:1px solid #6b776f"}"></i><b>${t(c.nom)}</b></button>`).join("")}</div><h3>${t("Équipement")}</h3>${Object.entries(EMPLACEMENTS).map(([k, e]) => `<div class="sl"><span>${t(e.nom)}</span><button data-s="${k}" data-d="-1" aria-label="${t(e.nom)} : ${t("précédent")}">‹</button><output data-o="${k}"></output><button data-s="${k}" data-d="1" aria-label="${t(e.nom)} : ${t("suivant")}">›</button></div>`).join("")}</div></div>`;
    document.body.append(el); const cv = el.querySelector("canvas"); P = { el, cv, role: "leader", vue: { yaw: -0.6, vise: -0.6, zoom: 1 }, raf: 0 };
    for (const n of ["pointerdown", "pointerup", "pointermove", "mousedown", "mouseup", "click", "dblclick", "contextmenu", "wheel"]) el.addEventListener(n, (e) => e.stopPropagation());
    el.addEventListener("click", clic); let x = null;
    cv.addEventListener("pointerdown", (e) => { x = e.clientX; cv.setPointerCapture?.(e.pointerId); }); cv.addEventListener("pointerup", () => { x = null; });
    cv.addEventListener("pointermove", (e) => { if (x === null || !P) return; P.vue.yaw = P.vue.vise = P.vue.yaw + (e.clientX - x) * 0.011; x = e.clientX; redessiner(); });
    cv.addEventListener("wheel", (e) => { e.preventDefault(); if (P) { P.vue.zoom = Math.max(0.42, Math.min(1.15, P.vue.zoom * (e.deltaY > 0 ? 1.1 : 1 / 1.1))); redessiner(); } }, { passive: false });
    window.addEventListener("keydown", touche, true); maj();
  }
  // un clic sur le Vestiaire construit ouvre le menu
  let choisi = null;
  setInterval(() => { const s = window.__game?.fob?.sel, v = s && s.kind === KIND && s.built && !s.wrecked ? s : null; if (v && v !== choisi) ouvrir(); choisi = v; }, 200);
  etat.vestiaire = { ouvrir, fermer };
}
