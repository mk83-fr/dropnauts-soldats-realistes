// Uniformes et équipements des soldats : motifs de camouflage, coiffes, sacs, gilets, épaulières et insignes.
// Chaque pièce est une petite forme séparée ; un soldat = un uniforme + une pièce par emplacement.
// Repère : x = avant, y = haut, z = côté droit. « M » = tissu camouflé de l'uniforme (motif), sinon une couleur.
import * as F from "./formes.js?v=1.0.0";
const T = F.transformer, PI2 = Math.PI / 2;
const lisse = (m, it = 2, f = 0.45) => F.lisser(m, { iterations: it, force: f });
const cyl = (r, l, n = 10) => T(F.prisme(r, l, n), { y: -l / 2 });                       // cylindre vertical centré
const bloc = (w, h, d, c = 0.02) => T(F.plaqueChanfreinee(w, h, d, c), { y: -h / 2 });    // bloc aux arêtes cassées, centré
const M = "M";

// ---------------------------------------------------------------- uniformes
const FILET = { torse: (P, U) => buste(U), brasH: (P, U) => manchon(U, 0.088, 0.078, 0.03, -0.22, 7, 5, { long: 0.13, graine: 6 }), avantBras: (P, U) => manchon(U, 0.066, 0.058, 0, -0.16, 6, 4, { long: 0.1, graine: 7 }), cuisse: (P, U) => manchon(U, 0.098, 0.086, -0.03, -0.34, 7, 6, { long: 0.14, graine: 8 }), tibia: (P, U) => manchon(U, 0.074, 0.064, 0, -0.26, 6, 5, { long: 0.12, graine: 9 }) };
const C_FILET = { treillisSombre: "M", casque: "M", gilet: 0x4d5233, poche: 0x454a2c, sangle: 0x35361f, gants: 0x3a3a24, botte: 0x352d1f, visiere: 0x1a1c16 };
const T_FILET = { coiffe: "feuillage", visage: "peinture", sac: "aucun", gilet: "leger", epaules: "aucune", ceinture: "couteau", insigne: "aucun" };
const SANG = 0xb3261e, BLANC = 0xe8e6df;
export const UNIFORMES = {
  dropnauts: { nom: "Dropnauts", detail: "Vert olive d'origine", c: {} , casque: "standard" },
  usa: { nom: "États-Unis", detail: "Camouflage multi-environnement", motif: "usa", casque: "usa", drapeau: "usa", beret: 0x1b1d20,
    c: { treillisSombre: M, casque: M, gilet: 0x877354, poche: 0x7c6a4c, sangle: 0x5f523c, gants: 0x6f6047, botte: 0x74593c, visiere: 0x1b1a18 } },
  france: { nom: "France", detail: "Camouflage Centre-Europe", motif: "france", casque: "france", drapeau: "france", beret: 0x1f2b45,
    c: { treillisSombre: M, casque: M, gilet: 0x4b5138, poche: 0x434932, sangle: 0x2f3024, gants: 0x26251f, botte: 0x2a211a, visiere: 0x191c1f } },
  allemagne: { nom: "Allemagne", detail: "Flecktarn", motif: "allemagne", casque: "allemagne", drapeau: "allemagne", beret: 0x4a1520,
    c: { treillisSombre: M, casque: M, gilet: 0x4a4f35, poche: 0x3f442d, sangle: 0x2b2d20, gants: 0x23231c, botte: 0x1f1b17, visiere: 0x15181a } },
  royaumeuni: { nom: "Royaume-Uni", detail: "Camouflage à coups de pinceau", motif: "royaumeuni", casque: "royaumeuni", drapeau: "royaumeuni", beret: 0x57211f,
    c: { treillisSombre: M, casque: M, gilet: 0x7d7450, poche: 0x716845, sangle: 0x524b33, gants: 0x4a422f, botte: 0x4b3626, visiere: 0x1b1a16 } },
  // tenues complètes : l'uniforme et tout l'équipement d'un coup (modifiable ensuite pièce par pièce)
  camoufle: { nom: "Filet complet", detail: "", roles: ["recon"], motif: "feuillage", dense: true, casque: "standard", corps: FILET, c: C_FILET, complet: T_FILET },
  filetbuste: { nom: "Veste de filet", detail: "", roles: ["recon"], motif: "feuillage", dense: true, casque: "standard", corps: { torse: FILET.torse, brasH: FILET.brasH, avantBras: FILET.avantBras }, c: C_FILET, complet: { ...T_FILET, visage: "foulard", ceinture: "gourde" } },
  filetleger: { nom: "Cape légère", detail: "", roles: ["recon"], motif: "feuillage", dense: true, casque: "standard", corps: { torse: (P, U) => cape(U) }, c: C_FILET, complet: { ...T_FILET, coiffe: "brousse", ceinture: "pistolet" } },
  demineur: { nom: "Démineur", roles: ["engineer"], detail: "Combinaison lourde", casque: "standard", corps: {
      torse: (P) => [[T(lisse(F.biseau(0.36, 0.44, 0.5, 0.5), 2, 0.4), { y: 0.04 }), P.gilet], [T(lisse(bloc(0.05, 0.4, 0.34, 0.03), 1, 0.3), { x: 0.19, y: 0.31 }), P.poche], [T(lisse(bloc(0.05, 0.3, 0.26, 0.03), 1, 0.3), { x: 0.17, y: -0.03 }), P.poche], [T(lisse(F.prisme(0.19, 0.14, 14, { rHaut: 0.16 }), 1, 0.3), { y: 0.5 }), P.gilet], [T(bloc(0.03, 0.05, 0.12, 0.01), { x: 0.22, y: 0.42 }), 0xd8862a]],
      brasH: (P) => [[membre(0.092, 0.082, 0.25), P.gilet]], avantBras: (P) => [[membre(0.078, 0.066, 0.19), P.gilet]], cuisse: (P) => [[membre(0.115, 0.098, 0.36), P.gilet], [T(lisse(bloc(0.04, 0.24, 0.14, 0.02), 1, 0.3), { x: 0.1, y: -0.2 }), P.poche]], tibia: (P) => [[membre(0.095, 0.085, 0.3), P.gilet], [T(lisse(bloc(0.04, 0.24, 0.12, 0.02), 1, 0.3), { x: 0.082, y: -0.17 }), P.poche]] },
    c: { treillis: 0x5c6146, treillisSombre: 0x4f543c, casque: 0x565b41, gilet: 0x62674a, poche: 0x4b5039, sangle: 0x2c2d24, gants: 0x2a2923, botte: 0x26221d, visiere: 0x20262a }, complet: { coiffe: "demineur", visage: "rien", sac: "aucun", gilet: "aucun", epaules: "aucune", ceinture: "rien", insigne: "aucun" } },
  sapeur: { nom: "Sapeur d'assaut", detail: "", roles: ["engineer"], motif: "france", casque: "allemagne", corps: {
      avantBras: (P) => [[T(lisse(bloc(0.05, 0.17, 0.11, 0.018), 1, 0.3), { x: 0.03, y: -0.1 }), P.poche]], tibia: (P) => [[T(lisse(bloc(0.045, 0.27, 0.12, 0.018), 1, 0.3), { x: 0.05, y: -0.18 }), P.poche], [T(bloc(0.1, 0.025, 0.115, 0.005), { x: 0.01, y: -0.12 }), P.sangle], [T(bloc(0.1, 0.025, 0.11, 0.005), { x: 0.01, y: -0.26 }), P.sangle]], cuisse: (P) => [[T(lisse(bloc(0.05, 0.2, 0.13, 0.02), 1, 0.3), { x: 0.055, y: -0.19 }), P.poche]] },
    c: { treillisSombre: M, casque: 0x3d4231, gilet: 0x474b37, poche: 0x35392a, sangle: 0x24251c, gants: 0x5d4a30, botte: 0x231d17, visiere: 0x14171a }, complet: { coiffe: "ecran", visage: "foulard", sac: "genie", gilet: "lourd", epaules: "plaques", ceinture: "outils", insigne: "aucun" } },
  soudeur: { nom: "Soudeur", detail: "", roles: ["engineer"], casque: "standard", corps: {
      torse: (P) => [[T(lisse(F.biseau(0.025, 0.3, 0.42, 0.42), 1, 0.3), { x: 0.138, y: 0.04 }), P.gilet], [T(lisse(F.biseau(0.025, 0.34, 0.34, 0.34), 1, 0.3), { x: 0.15, y: -0.33 }), P.gilet], ...[-1, 1].flatMap((s) => [[T(bloc(0.29, 0.015, 0.035, 0.004), { y: 0.533, z: s * 0.1 }), P.gilet], [T(bloc(0.015, 0.42, 0.035, 0.004), { x: -0.128, y: 0.33, z: s * 0.1 }), P.gilet], [T(bloc(0.015, 0.1, 0.035, 0.004), { x: 0.135, y: 0.49, z: s * 0.1 }), P.gilet]]), [T(bloc(0.02, 0.12, 0.17, 0.006), { x: 0.158, y: 0.18 }), P.poche]],
      avantBras: (P) => [[membre(0.064, 0.058, 0.15), P.gilet], [T(cyl(0.068, 0.02, 12), { y: -0.01 }), P.poche]] },
    c: { treillis: 0x3e4a57, treillisSombre: 0x36414d, casque: 0x24272a, gilet: 0x6b4a2c, poche: 0x553a22, sangle: 0x2c2420, gants: 0x7a5530, botte: 0x2a211a, visiere: 0x0e1416 }, complet: { coiffe: "soudeur", visage: "rien", sac: "bouteilles", gilet: "aucun", epaules: "aucune", ceinture: "outils", insigne: "aucun" } },
  mecano: { nom: "Mécanicien", detail: "", roles: ["engineer"], casque: "standard", corps: {
      torse: (P) => [...[0.2, 0.33].map((y) => [T(F.prisme(0.186, 0.035, 14), { y, sx: 0.67 }), 0xd9dcd2]), [T(bloc(0.02, 0.09, 0.09, 0.006), { x: 0.118, y: 0.43, z: 0.09 }), P.poche], [T(bloc(0.008, 0.42, 0.014, 0.002), { x: 0.122, y: 0.3 }), 0xb9bcb4]], brasH: () => [[T(cyl(0.064, 0.03, 12), { y: -0.17 }), 0xd9dcd2]], tibia: () => [[T(cyl(0.062, 0.035, 12), { y: -0.17 }), 0xd9dcd2]] },
    c: { treillis: 0xc4642a, treillisSombre: 0xb05723, casque: 0xd9a92e, gilet: 0x3a3d40, poche: 0x8f4a20, sangle: 0x2b2622, gants: 0x4a3b28, botte: 0x2a211a, visiere: 0x15181a }, complet: { coiffe: "chantier", visage: "rien", sac: "genie", gilet: "aucun", epaules: "aucune", ceinture: "outils", insigne: "aucun" } },
  forces: { nom: "Forces spéciales", roles: ["leader", "rifleman", "gunner", "grenadier"], detail: "Tout en noir", casque: "usa", drapeau: null,
    c: { treillis: 0x24262a, treillisSombre: 0x1d1f22, casque: 0x202225, gilet: 0x2d3034, poche: 0x26292c, sangle: 0x151618, gants: 0x141517, botte: 0x131314, visiere: 0x0e0f11 }, complet: { coiffe: "jvn", visage: "cagoule", sac: "assaut", gilet: "lourd", epaules: "aucune", ceinture: "pistolet", insigne: "aucun" } },
  chimique: { nom: "Protection chimique", roles: ["engineer", "medic"], detail: "Combinaison et masque à gaz", casque: "standard", corps: { torse: (P) => [[T(lisse(F.biseau(0.27, 0.38, 0.52, 0.5), 2, 0.4), { y: 0.0 }), P.treillis], [T(bloc(0.012, 0.42, 0.02, 0.003), { x: 0.134, y: 0.27 }), 0x3a3524]], brasH: (P) => [[membre(0.078, 0.07, 0.26), P.treillis]], avantBras: (P) => [[membre(0.068, 0.056, 0.19), P.treillis]], cuisse: (P) => [[membre(0.098, 0.082, 0.39), P.treillis]], tibia: (P) => [[membre(0.082, 0.07, 0.3), P.treillis]] },
    c: { treillis: 0xc4a22b, treillisSombre: 0xb39224, casque: 0xc4a22b, gilet: 0x3b3e38, poche: 0x33362f, sangle: 0x26282a, gants: 0x1b1c1e, botte: 0x1b1c1e, visiere: 0x16191b }, complet: { coiffe: "capuche", visage: "gaz", sac: "bouteilles", gilet: "aucun", epaules: "aucune", ceinture: "gourde", insigne: "aucun" } },
  hiver: { nom: "Hiver", roles: ["leader", "medic", "gunner", "rifleman", "grenadier"], detail: "Tenue blanche de neige", motif: "hiver", casque: "royaumeuni",
    c: { treillisSombre: M, casque: M, gilet: 0xb9bcb8, poche: 0xa6aaa6, sangle: 0x6f7370, gants: 0x4c5052, botte: 0xa9a79e, visiere: 0x22282d }, complet: { coiffe: "bonnet", visage: "foulard", sac: "assaut", gilet: "standard", epaules: "aucune", ceinture: "chargeurs", insigne: "aucun" } },
};
const membre = (r1, r2, l) => F.membre(r1, r2, l, { seg: 10, anneaux: 3 });
// Filet de camouflage : cordelettes nouées en losanges sur une surface, avec des touffes de fils de jute à chaque nœud.
// surf(u, v) → [point, normale] ; u fait le tour, v descend ; les fils tombent vers le bas en s'écartant un peu.
const FORET = [0x6c6f40, 0x857d54, 0x9c8c60, 0x505830, 0x665437, 0x7b814c, 0x45452a];
let JUTE = FORET, CORDE = 0x4b4630;
const teinter = (U) => { JUTE = U?.jute || FORET; CORDE = U?.corde || 0x4b4630; };
function ruban(m, pts, larg, cote, nor) {                         // bande souple, visible des deux côtés
  for (const sens of [1, -1]) {
    const o = m.pos.length / 3, N = pts.length;
    pts.forEach((p, k) => { const l = larg * (k === N - 1 ? 0.25 : 1) / 2; for (const s of [-1, 1]) { m.pos.push(p[0] + cote[0] * l * s, p[1] + cote[1] * l * s, p[2] + cote[2] * l * s); m.nor.push(nor[0] * 0.8, nor[1] * 0.8 + 0.45, nor[2] * 0.8); m.uv.push(0, 0); } });
    for (let k = 0; k < N - 1; k++) { const a = o + k * 2; if (sens > 0) m.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); else m.idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
  }
}
let DENSITE = 1;
export const densite = (d) => { DENSITE = d; };                   // moins de fils pour les soldats éloignés
function filet(surf, nu, nv, { boucle = true, fils = 4, long = 0.12, graine = 1, cordes = true } = {}) {
  fils = Math.max(1, Math.round(fils * DENSITE)); const EP = DENSITE < 1 ? 1.7 : 1;
  const h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233 + graine * 37.7) * 43758.5453; return v - Math.floor(v); };
  const lots = JUTE.map(() => F.maillage()), corde = F.maillage(), S = (i, j) => surf((boucle ? ((i + (j % 2) / 2) % nu) : Math.min(nu - 1, i + (j % 2) / 2)) / (boucle ? nu : nu - 1), j / (nv - 1));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const q = j * nu + i, [p, n] = S(i, j), t = [-n[2], 0, n[0]];
    if (cordes && DENSITE === 1 && j < nv - 1) for (const k of j % 2 ? [0, 1] : [-1, 0]) { if (!boucle && (i + k < 0 || i + k >= nu)) continue; const [b] = S((i + k + nu) % nu, j + 1), d = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], l = Math.hypot(...d) || 1, c = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]].map((v) => v / l); ruban(corde, [p, b], 0.007, c, n); }
    for (let f = 0; f < fils; f++) {
      const z = q * 9 + f, L = long * (0.55 + 0.75 * h(z, 1)), e = 0.012 + 0.026 * h(z, 2), g = (h(z, 3) - 0.5) * 0.75, a = (h(z, 4) - 0.5) * 1.6, co = [t[0] * Math.cos(a) + n[0] * Math.sin(a), 0, t[2] * Math.cos(a) + n[2] * Math.sin(a)];
      const P = (k, y) => [p[0] + n[0] * k + t[0] * g * L * y, p[1] - L * y, p[2] + n[2] * k + t[2] * g * L * y];
      ruban(lots[Math.floor(h(z >> 1, 5) * JUTE.length)], [[p[0], p[1] + 0.006, p[2]], P(e, 0.35), P(e * 0.7, 1)], (0.009 + 0.012 * h(z, 6)) * EP, co, n);
    }
  }
  return [[corde, CORDE], ...lots.map((m, k) => [m, JUTE[k]])].filter(([m]) => m.idx.length);
}
// manchon de filet autour d'un membre (axe -y), et cape qui part des épaules et tombe dans le dos
const manchon = (U, r1, r2, y1, y2, nu, nv, o) => (teinter(U), filet((u, v) => { const a = u * PI2 * 4, r = r1 + (r2 - r1) * v; return [[Math.cos(a) * r, y1 + (y2 - y1) * v, Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)]]; }, nu, nv, o));
const cape = (U) => { teinter(U); return [
  ...filet((u, v) => { const a = 1.15 + u * (6.283 - 2.3), pli = 0.014 * Math.sin(a * 9) * v, bord = 0.06 * Math.sin(a * 5 + 1) * v, rx = 0.15 + 0.12 * Math.sqrt(v) + pli, rz = 0.24 + 0.07 * v + pli; return [[Math.cos(a) * rx - 0.02, 0.555 - 0.92 * v + bord, Math.sin(a) * rz], [Math.cos(a), 0, Math.sin(a)]]; }, 15, 11, { boucle: false, fils: 4, long: 0.17, graine: 3 })]; };
const buste = (U) => [...cape(U),
  ...filet((u, v) => { const a = u * PI2 * 4; return [[Math.cos(a) * 0.158, 0.5 - 0.55 * v, Math.sin(a) * 0.198], [Math.cos(a), 0, Math.sin(a)]]; }, 12, 7, { fils: 4, long: 0.13, graine: 2 })];
// voile sur la tête : dôme puis chute sur la nuque et les côtés, visage dégagé
const voile = (U) => { teinter(U); return [
  ...filet((u, v) => { const a = u * PI2 * 4, b = v * 1.45; return [[Math.cos(a) * 0.15 * Math.sin(b + 0.12), 0.05 + 0.15 * Math.cos(b), Math.sin(a) * 0.145 * Math.sin(b + 0.12)], [Math.cos(a), 0.4, Math.sin(a)]]; }, 11, 5, { fils: 4, long: 0.075, graine: 4 }),
  ...filet((u, v) => { const a = 0.95 + u * (6.283 - 1.9), r = 0.142 + 0.055 * v; return [[Math.cos(a) * r - 0.012, 0.06 - 0.24 * v, Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)]]; }, 12, 5, { boucle: false, fils: 5, long: 0.13, graine: 5 })]; };

// ---------------------------------------------------------------- camouflages au choix, applicables à toutes les tenues
export const CAMOS = {
  origine: { nom: "D'origine" },
  foret: { nom: "Forêt", motif: "feuillage", jute: null, corde: 0x4b4630, c: { gilet: 0x4d5233, poche: 0x454a2c, sangle: 0x35361f, gants: 0x3a3a24, botte: 0x352d1f } },
  jungle: { nom: "Jungle", motif: "jungle", jute: [0x3f6a30, 0x56803a, 0x2f5227, 0x6f8f42, 0x274220, 0x4b7434, 0x5a4a2c], corde: 0x33422a, c: { gilet: 0x35502c, poche: 0x2d4526, sangle: 0x23301c, gants: 0x2a3420, botte: 0x2a241a } },
  desert: { nom: "Désert", motif: "desert", jute: [0xb79f6f, 0xa1885a, 0xc9b688, 0x8a7349, 0x75613f, 0xbba877, 0x94875f], corde: 0x7d6a45, c: { gilet: 0x9a8459, poche: 0x8a754d, sangle: 0x6a593c, gants: 0x75633f, botte: 0x86693f } },
  neige: { nom: "Neige", motif: "hiver", jute: [0xe8eae7, 0xd5d9d7, 0xf1f2ef, 0xbcc3c3, 0x9aa3a4, 0xdfe2de, 0x7d7a6b], corde: 0xb9bdba, c: { gilet: 0xb9bcb8, poche: 0xa6aaa6, sangle: 0x7f8482, gants: 0x5a5f61, botte: 0xa9a79e } },
  ville: { nom: "Ville", motif: "ville", jute: [0x6f7072, 0x87857f, 0x55575a, 0x9b968b, 0x47484a, 0x7c6e60, 0x646a66], corde: 0x505152, c: { gilet: 0x4c4e50, poche: 0x434547, sangle: 0x2f3133, gants: 0x2c2d2f, botte: 0x29292a } },
  nuit: { nom: "Nuit", motif: "nuit", jute: [0x23272e, 0x2f353d, 0x1a1d22, 0x3b424b, 0x15171b, 0x2a3036, 0x33343a], corde: 0x202328, c: { gilet: 0x23272c, poche: 0x1d2024, sangle: 0x131518, gants: 0x141619, botte: 0x131314 } },
};
// identifiant d'une tenue (« uniforme » ou « uniforme@camouflage ») et fiche correspondante
export const idTenue = (t) => (t.camo && t.camo !== "origine" ? t.uniforme + "@" + t.camo : t.uniforme);
const fiches = new Map();
export function fiche(id) {
  if (UNIFORMES[id]) return UNIFORMES[id]; let f = fiches.get(id);
  if (!f) { const [u, k] = id.split("@"), U = UNIFORMES[u], K = CAMOS[k]; if (!U || !K) return UNIFORMES.dropnauts; f = { ...U, motif: K.motif, jute: K.jute, corde: K.corde, c: { ...U.c, treillisSombre: M, casque: M, ...K.c } }; fiches.set(id, f); }
  return f;
}

// ---------------------------------------------------------------- motifs (image carrée ; la bande du bas reste blanche pour les pièces unies)
export const TAILLE = 512, BANDE = 48;
const hach = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function bruit(x, y, s) { const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), p = hach(a, b, s), q = hach(a + 1, b, s), r = hach(a, b + 1, s), t = hach(a + 1, b + 1, s); return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v; }
const taches = (x, y, s) => 0.62 * bruit(x, y, s) + 0.26 * bruit(x * 2.3 + 7, y * 2.3 + 3, s + 1) + 0.12 * bruit(x * 5.1, y * 5.1, s + 2);
const COUL = {
  // liste [couleur, étirement x, étirement y, seuil, graine] peinte de bas en haut
  usa: { fond: 0xa59672, couches: [[0x7f7b57, 9, 15, 0.52, 11], [0x67704a, 11, 20, 0.6, 21], [0x6e5740, 12, 26, 0.625, 31], [0xc2b691, 14, 34, 0.665, 41], [0x463a2d, 20, 46, 0.7, 51]] },
  france: { fond: 0xa9986f, couches: [[0x59683f, 4.2, 9, 0.44, 13], [0x67482f, 4.6, 10, 0.565, 23], [0x20211d, 5.5, 15, 0.655, 33]] },
  feuillage: { fond: 0x6b6a3f, couches: [[0x4c5a30, 12, 14, 0.46, 61], [0x83774b, 14, 18, 0.58, 71], [0x33401f, 13, 20, 0.62, 81], [0x4a3b26, 16, 24, 0.67, 91]] },
  desert: { fond: 0xbfa878, couches: [[0xa58c5c, 6, 12, 0.5, 64], [0xd2c197, 8, 18, 0.61, 74], [0x7d6643, 11, 24, 0.68, 84]] },
  jungle: { fond: 0x4a7034, couches: [[0x2f5226, 6, 13, 0.48, 66], [0x7d8f45, 9, 20, 0.62, 76], [0x4a3a22, 10, 22, 0.65, 86], [0x1d2a18, 13, 26, 0.69, 96]] },
  nuit: { fond: 0x2a3037, couches: [[0x1c2026, 6, 11, 0.5, 67], [0x3a424c, 9, 17, 0.63, 77], [0x121417, 11, 22, 0.66, 87]] },
  ville: { fond: 0x8a8a86, couches: [[0x67696b, 7, 11, 0.5, 65], [0xa9a69c, 9, 15, 0.62, 75], [0x3f4143, 10, 20, 0.65, 85]] },
  hiver: { fond: 0xe4e6e3, couches: [[0xbfc6c6, 6, 11, 0.56, 63], [0x8d979a, 9, 18, 0.66, 73], [0x59605f, 14, 30, 0.72, 83]] },
  royaumeuni: { fond: 0xaa9f74, couches: [[0x6f7747, 6, 16, 0.5, 17], [0x5a4431, 7, 22, 0.6, 27], [0xc4b98f, 12, 40, 0.69, 37], [0x3f4a2c, 9, 34, 0.67, 47]] },
};
export function motif(nom) {
  const N = TAILLE, d = new Uint8Array(N * N * 4).fill(255);
  const pt = (i, hex) => { d[i] = hex >> 16; d[i + 1] = (hex >> 8) & 255; d[i + 2] = hex & 255; };
  if (nom === "allemagne") {           // flecktarn : grappes de petites taches rondes
    for (let y = BANDE; y < N; y++) for (let x = 0; x < N; x++) pt((y * N + x) * 4, 0x858a63);
    for (const [hex, s, seuil] of [[0x566a3c, 5, 0.44], [0x33452b, 6, 0.55], [0x6a432f, 7, 0.585], [0x20231c, 8, 0.64]]) {
      const pas = 9;
      for (let j = Math.ceil(BANDE / pas); j < N / pas; j++) for (let i = 0; i < N / pas; i++) {
        const cx = (i + hach(i, j, s)) * pas, cy = (j + hach(i, j, s + 90)) * pas;
        if (0.7 * bruit(cx / 46, cy / 46, s) + 0.3 * bruit(cx / 17, cy / 17, s + 40) < seuil) continue;
        const r = 4 + 4.5 * hach(i, j, s + 180), a = Math.max(BANDE, Math.floor(cy - r)), b = Math.min(N - 1, Math.ceil(cy + r));
        for (let y = a; y <= b; y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(N - 1, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) pt((y * N + x) * 4, hex);
      }
    }
  } else {
    const c = COUL[nom];
    for (let y = BANDE; y < N; y++) for (let x = 0; x < N; x++) { let h = c.fond; const u = x / N, v = y / N; for (const [hex, ex, ey, s, g] of c.couches) if (taches(u * ex, v * ey, g) > s) h = hex; pt((y * N + x) * 4, h); }
  }
  return d;
}

// ---------------------------------------------------------------- pièces
// tête : origine au centre de la tête ; torse : origine au bassin (0,82 m du sol)
const coque = (r = 0.148, bord = -0.005, evase = 0) => T(F.revolution([[0, 0.17], [r * 0.62, 0.153], [r * 0.92, 0.095], [r, 0.035], [r + evase, bord], [0, bord]], 16, { lisse: true }), { rx: -PI2, y: 0.03, sx: 1.1 });
const casques = {
  standard: () => [[T(F.revolution([[0, 0.17], [0.09, 0.15], [0.135, 0.09], [0.145, 0.03], [0.14, -0.005], [0, -0.005]], 14, { lisse: true }), { rx: -PI2, y: 0.03 }), "casque"]],
  // coupe haute avec rails latéraux
  usa: (P) => [[coque(0.15, 0.012), "casque"], ...[-1, 1].map((s) => [T(bloc(0.15, 0.028, 0.014, 0.005), { x: -0.01, y: 0.062, z: s * 0.151 }), P.sangle]), [T(bloc(0.03, 0.05, 0.05, 0.008), { x: 0.152, y: 0.115 }), "visiere"], [T(bloc(0.04, 0.05, 0.07, 0.01), { x: -0.165, y: 0.07 }), P.sangle]],
  // calotte ronde avec petite visière
  france: (P) => [[coque(0.15, -0.012, 0.006), "casque"], [T(lisse(F.biseau(0.07, 0.2, 0.014, 0.02, { retraitCotes: 0.03 }), 1, 0.4), { x: 0.175, y: 0.022, rz: -0.18 }), "casque"], [T(cyl(0.158, 0.014, 16), { y: 0.052, sx: 1.08 }), P.sangle]],
  // bords descendant sur les oreilles et la nuque
  allemagne: (P) => [[coque(0.15, 0.0, 0.012), "casque"], ...[-1, 1].map((s) => [T(lisse(bloc(0.17, 0.1, 0.03, 0.012), 1, 0.4), { x: -0.03, y: -0.012, z: s * 0.148, rx: s * -0.1 }), "casque"]), [T(lisse(bloc(0.03, 0.1, 0.24, 0.012), 1, 0.4), { x: -0.16, y: -0.005 }), "casque"]],
  // couvre-casque plissé et bande élastique
  royaumeuni: (P) => [[coque(0.155, -0.02, 0.004), "casque"], [T(cyl(0.162, 0.022, 16), { y: 0.06, sx: 1.09 }), P.gilet], ...[0, 1, 2, 3, 4].map((i) => [T(bloc(0.05, 0.03, 0.045, 0.01), { x: 0.13 * Math.cos(i * 1.26 + 0.4), z: 0.12 * Math.sin(i * 1.26 + 0.4), y: 0.12, ry: -i }), "casque"])],
};
const lunettes = (P, y, x) => [[T(bloc(0.035, 0.05, 0.17, 0.012), { x, y }), "visiere"], [T(cyl(0.157, 0.02, 16), { y, sx: 1.08 }), P.sangle]];
const jvn = (y, x, rz) => [[T(bloc(0.05, 0.05, 0.05, 0.01), { x: x - 0.04, y: 0.125 }), 0x1c1e21], ...[-1, 1].map((s) => [T(cyl(0.024, 0.09, 10), { x, y, z: s * 0.034, rz: PI2 + rz }), 0x1c1e21]), ...[-1, 1].map((s) => [T(cyl(0.019, 0.006, 10), { x: x + 0.047 * Math.cos(rz), y: y + 0.047 * Math.sin(rz), z: s * 0.034, rz: PI2 + rz }), 0x4f8f5c])];
export const COIFFES = {
  casque: { nom: "Casque", f: () => [] },
  lunettes: { nom: "Casque, masque relevé", f: (P) => lunettes(P, 0.115, 0.135) },
  ecran: { nom: "Casque, masque baissé", f: (P) => [[T(lisse(bloc(0.05, 0.075, 0.18, 0.015), 1, 0.35), { x: 0.115, y: 0.01 }), "visiere"], [T(cyl(0.155, 0.02, 16), { y: 0.03, sx: 1.05 }), P.sangle]] },
  ecouteurs: { nom: "Casque et écouteurs", f: () => [...[-1, 1].map((s) => [T(lisse(bloc(0.09, 0.1, 0.05, 0.015), 1, 0.4), { z: s * 0.145, y: -0.02 }), 0x2a2c28]), [F.segment([0.02, -0.05, 0.16], [0.13, -0.075, 0.05], 0.007), 0x1b1c1e], [T(bloc(0.02, 0.02, 0.03, 0.005), { x: 0.135, y: -0.075, z: 0.04 }), 0x1b1c1e]] },
  jvn: { nom: "Vision nocturne relevée", f: () => jvn(0.205, 0.17, 0.75) },
  jvnbaissee: { nom: "Vision nocturne baissée", f: () => jvn(0.03, 0.19, 0) },
  beret: { nom: "Béret", nu: true, f: (P, U) => [[T(F.revolution([[0, 0.115], [0.1, 0.11], [0.158, 0.085], [0.165, 0.06], [0.128, 0.03], [0, 0.03]], 16, { lisse: true }), { rx: -PI2 + 0.2, y: 0.045, z: 0.02 }), U.beret || 0x3b4a2c], [T(cyl(0.129, 0.022, 16), { y: 0.075 }), 0x17171a], [T(bloc(0.012, 0.035, 0.03, 0.005), { x: 0.128, y: 0.115, z: -0.05 }), 0xb89b4a]] },
  brousse: { nom: "Chapeau de brousse", nu: true, f: (P) => [[T(F.revolution([[0, 0.12], [0.1, 0.115], [0.128, 0.09], [0.134, 0.0], [0, 0.0]], 14, { lisse: true }), { rx: -PI2, y: 0.055 }), "casque"], [T(F.revolution([[0.125, 0.02], [0.235, -0.012], [0.235, -0.022], [0.12, 0.004]], 16, { lisse: true }), { rx: -PI2, y: 0.06 }), "casque"], [T(cyl(0.137, 0.022, 14), { y: 0.082 }), P.sangle]] },
  casquette: { nom: "Casquette", nu: true, f: (P) => [[T(F.revolution([[0, 0.115], [0.09, 0.1], [0.128, 0.05], [0.13, 0.0], [0, 0.0]], 14, { lisse: true }), { rx: -PI2, y: 0.05 }), "casque"], [T(lisse(F.biseau(0.13, 0.17, 0.008, 0.016, { retraitCotes: 0.01 }), 1, 0.3), { x: 0.17, y: 0.055, rz: -0.14 }), "casque"], ...[-1, 1].map((s) => [T(lisse(bloc(0.08, 0.09, 0.045, 0.015), 1, 0.4), { z: s * 0.14, y: -0.02 }), 0x2a2c28])] },
  bonnet: { nom: "Bonnet", nu: true, f: (P) => [[T(F.revolution([[0, 0.135], [0.08, 0.125], [0.125, 0.075], [0.132, 0.0], [0, 0.0]], 14, { lisse: true }), { rx: -PI2, y: 0.045 }), P.gants], [T(cyl(0.137, 0.045, 14), { y: 0.058 }), P.sangle]] },
  capuche: { nom: "Capuche", nu: true, f: () => [[T(lisse(F.biseau(0.17, 0.27, 0.27, 0.27), 2, 0.45), { x: -0.045, y: -0.09 }), "treillis"], [T(lisse(F.biseau(0.13, 0.27, 0.09, 0.09), 2, 0.4), { x: 0.055, y: 0.095 }), "treillis"], ...[-1, 1].map((s) => [T(lisse(bloc(0.1, 0.2, 0.035, 0.015), 1, 0.4), { x: 0.06, y: 0.01, z: s * 0.118 }), "treillis"]), [T(lisse(F.prisme(0.15, 0.07, 14, { rHaut: 0.12 }), 1, 0.3), { y: -0.145 }), "treillis"]] },
  feuillage: { nom: "Voile de filet", nu: true, roles: ["recon"], f: (P, U) => [[T(F.revolution([[0, 0.125], [0.085, 0.115], [0.122, 0.07], [0.128, 0.0], [0, 0.0]], 12, { lisse: true }), { rx: -PI2, y: 0.045 }), "treillis"], [T(lisse(F.biseau(0.13, 0.225, 0.22, 0.22), 2, 0.45), { x: -0.052, y: -0.125 }), "treillis"], [T(lisse(F.prisme(0.12, 0.09, 12, { rHaut: 0.1 }), 1, 0.4), { x: -0.02, y: -0.19 }), "treillis"], ...voile(U)] },
  soudeur: { nom: "Masque de soudeur", nu: true, roles: ["engineer"], f: (P) => [[T(F.revolution([[0, 0.12], [0.085, 0.11], [0.125, 0.06], [0.13, 0.0], [0, 0.0]], 12, { lisse: true }), { rx: -PI2, y: 0.045 }), P.poche], [T(lisse(F.biseau(0.09, 0.235, 0.27, 0.25), 2, 0.4), { x: 0.105, y: -0.15 }), 0x2a2d30], [T(bloc(0.02, 0.055, 0.13, 0.006), { x: 0.15, y: 0.01 }), 0x14181a], [T(bloc(0.008, 0.036, 0.105, 0.003), { x: 0.161, y: 0.01 }), 0x3f7d5a], ...[-1, 1].map((s) => [T(cyl(0.024, 0.02, 10), { x: 0.02, y: 0.05, z: s * 0.128, rx: PI2 }), 0x15171a])] },
  chantier: { nom: "Casque de chantier", nu: true, roles: ["engineer"], f: () => [[coque(0.147, -0.004, 0.002), 0xe0b02c], [T(F.revolution([[0.14, 0.006], [0.178, -0.006], [0.178, -0.014], [0.14, -0.004]], 16, { lisse: true }), { rx: -PI2, y: 0.036, sx: 1.12 }), 0xe0b02c], [T(lisse(bloc(0.25, 0.02, 0.035, 0.008), 1, 0.3), { y: 0.196 }), 0xe0b02c], [T(bloc(0.03, 0.035, 0.045, 0.006), { x: 0.165, y: 0.09 }), 0x2a2d30], [T(cyl(0.017, 0.008, 10), { x: 0.183, y: 0.09, rz: PI2 }), 0xfff0c0], ...[-1, 1].map((s) => [T(lisse(bloc(0.08, 0.09, 0.045, 0.015), 1, 0.4), { z: s * 0.15, y: -0.02 }), 0x9a2d22])] },
  demineur: { nom: "Casque de démineur", nu: true, roles: ["engineer"], f: (P) => [[T(lisse(F.biseau(0.3, 0.31, 0.33, 0.33), 3, 0.5), { x: -0.03, y: -0.13 }), "casque"], [T(lisse(bloc(0.05, 0.2, 0.235, 0.03), 1, 0.35), { x: 0.12, y: 0.02 }), "visiere"], [T(bloc(0.014, 0.012, 0.2, 0.003), { x: 0.147, y: 0.075 }), 0x7f98a5], [T(bloc(0.06, 0.03, 0.26, 0.01), { x: 0.115, y: 0.135 }), P.poche], ...[-1, 1].map((s) => [T(cyl(0.03, 0.03, 10), { x: 0.02, y: 0.02, z: s * 0.155, rx: PI2 }), P.sangle])] },
};
// bas du visage couvert, yeux dégagés
const tissu = (c, haut = -0.018) => [[T(lisse(F.biseau(0.216, 0.206, haut + 0.112, haut + 0.112), 2, 0.4), { y: -0.112 }), c], [T(lisse(F.biseau(0.15, 0.208, 0.1, 0.1), 1, 0.3), { x: -0.034, y: -0.04 }), c]];
export const VISAGES = {
  rien: { nom: "Visage nu", f: () => [] },
  cagoule: { nom: "Cagoule", f: () => [...tissu(0x1c1d20), [T(lisse(F.biseau(0.206, 0.196, 0.035, 0.035), 1, 0.3), { y: 0.032 }), 0x1c1d20]] },
  crane: { nom: "Foulard tête de mort", f: () => { const N = 0x1a1b1e, X = 0.1165; return [...tissu(N), [T(bloc(0.02, 0.092, 0.15, 0.008), { x: 0.103, y: -0.066 }), N],
    ...[-1, 1].flatMap((s) => [[T(F.boite(0.006, 0.02, 0.05), { x: X - 0.002, y: -0.047, z: s * 0.043, rx: s * 0.35 }), BLANC], [T(F.boite(0.006, 0.02, 0.007), { x: X - 0.002, y: -0.047, z: s * 0.009, rx: s * 0.35 }), BLANC]]),
    ...[-0.077, -0.1].flatMap((y, k) => [-2, -1, 0, 1, 2].map((i) => [T(F.boite(0.006, 0.019, 0.0165 - k * 0.002), { x: X - 0.002, y, z: i * (0.0205 - k * 0.003) }), BLANC]))]; } },
  foulard: { nom: "Foulard", f: (P) => [...tissu(P.sangle, -0.028), [T(lisse(F.prisme(0.135, 0.075, 12, { rHaut: 0.11 }), 1, 0.4), { y: -0.17 }), P.sangle]] },
  gaz: { nom: "Masque à gaz", f: () => [[T(lisse(bloc(0.06, 0.2, 0.18, 0.03), 2, 0.4), { x: 0.092, y: -0.01 }), 0x23272a], ...[-1, 1].flatMap((s) => [[T(cyl(0.036, 0.02, 12), { x: 0.124, y: 0.012, z: s * 0.044, rz: PI2 }), 0x14171a], [T(cyl(0.028, 0.008, 12), { x: 0.136, y: 0.012, z: s * 0.044, rz: PI2 }), 0x7fb0ac]]), [T(lisse(bloc(0.06, 0.07, 0.08, 0.02), 1, 0.4), { x: 0.13, y: -0.068 }), 0x1b1e21], [T(cyl(0.036, 0.05, 12), { x: 0.175, y: -0.075, rz: PI2 }), 0x4a4f45], [T(cyl(0.026, 0.006, 12), { x: 0.202, y: -0.075, rz: PI2 }), 0x15171a], [T(bloc(0.18, 0.022, 0.206, 0.005), { y: -0.005 }), 0x1b1e21]] },
  soleil: { nom: "Lunettes de soleil", f: () => [...[-1, 1].map((s) => [T(bloc(0.012, 0.036, 0.062, 0.005), { x: 0.107, y: 0.004, z: s * 0.04 }), 0x0f1113]), [T(F.boite(0.01, 0.008, 0.03), { x: 0.108, y: 0.01 }), 0x0f1113], ...[-1, 1].map((s) => [T(F.boite(0.12, 0.008, 0.006), { x: 0.045, y: 0.01, z: s * 0.1 }), 0x0f1113])] },
  barbe: { nom: "Barbe", f: () => [[T(lisse(F.biseau(0.09, 0.2, 0.06, 0.09), 2, 0.4), { x: 0.066, y: -0.125 }), 0x3d2819], [T(F.boite(0.012, 0.012, 0.075), { x: 0.104, y: -0.053 }), 0x3d2819], ...[-1, 1].map((s) => [T(F.boite(0.05, 0.08, 0.008), { x: 0.045, y: -0.08, z: s * 0.098 }), 0x3d2819])] },
  peinture: { nom: "Peinture de camouflage", f: () => [[0.045, 0.05, 0x3c4a26], [0.012, -0.03, 0x2a2f1d], [-0.022, 0.045, 0x55452c], [-0.045, -0.04, 0x3c4a26], [-0.078, 0.02, 0x2a2f1d]].map(([y, z, c]) => [T(F.boite(0.004, 0.017, 0.085), { x: 0.101, y, z, rx: 0.5 }), c]) },
};
const sac = (P, w, h, d, x, y, k) => [T(lisse(F.biseau(d, w, h, h * 0.92), 1, 0.35), { x, y }), k || "poche"];
const croix = (x, y, z, e, rot) => [[0.03, 0.1], [0.1, 0.03]].map(([w, h]) => [T(F.boite(e, h, w), { y: -h / 2 }), 0]).map(([m], i) => [T(T(m, { ry: rot || 0 }), { x, y, z }), SANG]);
export const SACS = {
  assaut: { nom: "Sac d'assaut", f: (P) => [sac(P, 0.28, 0.3, 0.16, -0.2, 0.18), [T(bloc(0.05, 0.13, 0.2, 0.015), { x: -0.295, y: 0.28 }), P.gilet]] },
  medecin: { nom: "Sac de soins", roles: ["medic"], f: (P) => [sac(P, 0.34, 0.44, 0.2, -0.22, 0.1), [T(bloc(0.012, 0.15, 0.15, 0.004), { x: -0.324, y: 0.33 }), BLANC], ...croix(-0.332, 0.33, 0, 0.008), ...[-1, 1].map((s) => [T(bloc(0.12, 0.2, 0.06, 0.015), { x: -0.22, y: 0.24, z: s * 0.19 }), P.gilet]), [T(cyl(0.05, 0.32, 10), { x: -0.22, y: 0.57, rx: PI2 }), BLANC]] },
  genie: { nom: "Sac du génie et outils", roles: ["engineer"], f: (P) => [sac(P, 0.36, 0.42, 0.22, -0.23, 0.08), [T(cyl(0.055, 0.4, 10), { x: -0.23, y: 0.55, rx: PI2 }), P.gilet], [T(cyl(0.016, 0.78, 8), { x: -0.36, y: 0.42, z: 0.12 }), 0x7a5c3a], [T(bloc(0.03, 0.17, 0.13, 0.01), { x: -0.365, y: 0.02, z: 0.12 }), 0x2c2f31], [T(cyl(0.012, 0.55, 8), { x: -0.355, y: 0.38, z: -0.11, rx: 0.12 }), 0x2c2f31], [T(bloc(0.03, 0.035, 0.16, 0.008), { x: -0.355, y: 0.66, z: -0.145, rx: 0.12 }), 0x9a3a24]] },
  munitions: { nom: "Caisson à munitions", roles: ["gunner"], f: (P) => [sac(P, 0.36, 0.36, 0.19, -0.215, 0.14, 0x3d4430), [T(bloc(0.21, 0.035, 0.38, 0.01), { x: -0.215, y: 0.5 }), 0x2b2f24], ...[0, 1, 2, 3, 4, 5].map((i) => [T(bloc(0.035, 0.022, 0.07, 0.005), { x: -0.12 + i * 0.045, y: 0.3 - i * 0.035, z: 0.215 }), i % 2 ? 0xb0893f : 0x8c6b2f]), [T(cyl(0.05, 0.3, 10), { x: -0.33, y: 0.2, rx: PI2 }), 0x23262a]] },
  radio: { nom: "Radio à grande antenne", roles: ["leader"], f: (P) => [sac(P, 0.28, 0.32, 0.17, -0.205, 0.17), [T(bloc(0.07, 0.2, 0.17, 0.01), { x: -0.32, y: 0.33, z: -0.03 }), 0x343a2e], [T(bloc(0.05, 0.03, 0.12, 0.006), { x: -0.315, y: 0.445, z: -0.03 }), 0x1d2022], [T(cyl(0.007, 1.0, 6), { x: -0.29, y: 0.95, z: 0.09, rx: 0.05 }), 0x16181a], [T(cyl(0.016, 0.1, 8), { x: -0.29, y: 0.47, z: 0.075 }), 0x1d2022], [F.segment([-0.28, 0.42, -0.12], [-0.05, 0.53, -0.2], 0.009), 0x16181a]] },
  eclaireur: { nom: "Sac d'éclaireur et cape", roles: ["recon"], f: (P) => [sac(P, 0.25, 0.27, 0.13, -0.185, 0.17), [T(lisse(F.transition([{ x: 0, profil: F.profils.ellipse(0.55, 0.3, 14) }, { x: 0.16, profil: F.profils.ellipse(0.3, 0.2, 14, 0.05) }], { points: 14 }), 2, 0.4), { rz: PI2, x: 0.13, y: 0.43 }), "treillis"], [T(cyl(0.007, 0.55, 6), { x: -0.24, y: 0.66, z: -0.1 }), 0x16181a]] },
  bouteilles: { nom: "Bouteilles d'air", roles: ["engineer", "medic"], f: (P) => [...[-1, 1].flatMap((s) => [[T(lisse(cyl(0.068, 0.38, 12), 1, 0.3), { x: -0.225, y: 0.29, z: s * 0.078 }), 0x7f8a8c], [T(cyl(0.022, 0.05, 8), { x: -0.225, y: 0.5, z: s * 0.078 }), 0x2a2d30]]), [T(bloc(0.05, 0.4, 0.26, 0.015), { x: -0.15, y: 0.29 }), P.sangle], [T(bloc(0.16, 0.03, 0.32, 0.008), { x: -0.22, y: 0.36 }), P.sangle], [F.segment([-0.22, 0.52, 0.07], [-0.02, 0.6, 0.17], 0.012), 0x1b1e21]] },
  aucun: { nom: "Sans sac", f: () => [] },
};
const porteChargeurs = (P, x, n = 3, y = 0.2) => Array.from({ length: n }, (_, i) => [T(F.plaqueChanfreinee(0.055, 0.12, 0.085, 0.013), { x, y, z: (i - (n - 1) / 2) * 0.098 }), "poche"]);
export const GILETS = {
  standard: { nom: "Gilet standard", f: (P) => [[T(lisse(F.biseau(0.28, 0.33, 0.32, 0.32), 1, 0.35), { y: 0.16 }), "gilet"], ...porteChargeurs(P, 0.16)] },
  // bretelles fines et petit panneau de poitrine : le ventre et les flancs restent en uniforme
  leger: { nom: "Harnais léger", f: (P) => [...[-1, 1].flatMap((s) => [[T(bloc(0.02, 0.24, 0.04, 0.006), { x: 0.115, y: 0.42, z: s * 0.095 }), "sangle"], [T(bloc(0.02, 0.4, 0.04, 0.006), { x: -0.117, y: 0.34, z: s * 0.085, rx: s * 0.12 }), "sangle"], [T(bloc(0.25, 0.02, 0.04, 0.006), { x: 0, y: 0.532, z: s * 0.095 }), "sangle"]]),
    [T(bloc(0.03, 0.13, 0.27, 0.01), { x: 0.118, y: 0.29 }), "gilet"], ...porteChargeurs(P, 0.145, 3, 0.235), [T(F.prisme(0.186, 0.028, 14), { y: 0.27, sx: 0.67 }), "sangle"]] },
  lourd: { nom: "Gilet lourd", f: (P) => [[T(lisse(F.biseau(0.31, 0.37, 0.4, 0.4), 1, 0.3), { y: 0.12 }), "gilet"], [T(bloc(0.05, 0.2, 0.22, 0.02), { x: 0.16, y: 0.38 }), "gilet"], ...porteChargeurs(P, 0.18, 4, 0.13), [T(lisse(F.prisme(0.15, 0.08, 12), 1, 0.3), { y: 0.49, sx: 0.95, sz: 1.05 }), "gilet"], [T(bloc(0.03, 0.18, 0.17, 0.02), { x: 0.13, y: -0.02 }), "gilet"]] },
  aucun: { nom: "Sans gilet", f: () => [] },
};
const boule = (r) => T(F.revolution([[0, r], [r * 0.7, r * 0.7], [r, 0], [r * 0.7, -r * 0.7], [0, -r]], 8, { lisse: true }), { rx: -PI2 });
const CEINT = {
  pistolet: (P) => [[T(lisse(bloc(0.09, 0.17, 0.04, 0.012), 1, 0.3), { x: 0.0, y: -0.05, z: 0.205 }), P.sangle], [T(bloc(0.035, 0.085, 0.032, 0.008), { x: -0.03, y: 0.055, z: 0.208, rz: 0.3 }), 0x1d1f22], [T(bloc(0.04, 0.07, 0.025, 0.006), { y: 0.05, z: 0.19 }), P.sangle]],
  couteau: (P) => [[T(bloc(0.04, 0.17, 0.02, 0.006), { x: 0.02, y: -0.045, z: -0.2 }), 0x2a2620], [T(cyl(0.013, 0.1, 8), { x: 0.02, y: 0.085, z: -0.2 }), 0x4b3a28], [T(F.boite(0.055, 0.01, 0.022), { x: 0.02, y: 0.035, z: -0.2 }), 0x8f9496]],
  grenades: () => [[0.115, 0.1], [0.135, 0.02], [0.125, -0.065]].flatMap(([x, z]) => [[T(boule(0.031), { x: x + 0.028, y: 0.02, z, sy: 1.15 }), 0x3d472a], [T(cyl(0.011, 0.026, 6), { x: x + 0.028, y: 0.064, z }), 0x8b8f86], [T(F.boite(0.006, 0.045, 0.01), { x: x + 0.044, y: 0.03, z, rz: -0.25 }), 0x9da19a]]),
  gourde: (P) => [[T(lisse(cyl(0.048, 0.15, 10), 1, 0.4), { x: -0.1, y: -0.015, z: -0.165 }), P.poche], [T(cyl(0.02, 0.03, 8), { x: -0.1, y: 0.07, z: -0.165 }), 0x22252a]],
  outils: (P) => [[T(lisse(bloc(0.1, 0.13, 0.05, 0.012), 1, 0.3), { x: 0.02, y: -0.035, z: 0.205 }), P.poche], [T(cyl(0.011, 0.17, 6), { x: 0.045, y: 0.03, z: 0.205 }), 0x8c6a42], [T(bloc(0.065, 0.028, 0.028, 0.005), { x: 0.045, y: 0.115, z: 0.205 }), 0x3a3e42], [T(cyl(0.009, 0.13, 6), { x: 0.0, y: 0.04, z: 0.21 }), 0xb23a2a], [T(lisse(bloc(0.09, 0.12, 0.05, 0.012), 1, 0.3), { x: 0.02, y: -0.03, z: -0.205 }), P.poche], [T(bloc(0.022, 0.2, 0.012, 0.003), { x: 0.02, y: 0.0, z: -0.24 }), 0xa9adb0], [T(bloc(0.05, 0.04, 0.014, 0.004), { x: 0.02, y: 0.105, z: -0.24 }), 0xa9adb0]],
  chargeurs: (P) => [[0.12, 0.09], [0.12, -0.09], [0.04, 0.185], [0.04, -0.185]].map(([x, z], i) => [T(F.plaqueChanfreinee(i < 2 ? 0.05 : 0.085, 0.12, i < 2 ? 0.085 : 0.05, 0.012), { x: x + (i < 2 ? 0.015 : 0), y: -0.055, z }), P.poche]),
};
export const CEINTURES = {
  rien: { nom: "Ceinture simple", f: () => [] },
  pistolet: { nom: "Pistolet à l'étui", f: CEINT.pistolet }, couteau: { nom: "Couteau", f: CEINT.couteau }, grenades: { nom: "Grenades", f: CEINT.grenades }, gourde: { nom: "Gourde", f: CEINT.gourde }, chargeurs: { nom: "Sacoches de chargeurs", f: CEINT.chargeurs }, outils: { nom: "Ceinture à outils", roles: ["engineer"], f: CEINT.outils },
  complete: { nom: "Pistolet, couteau, grenades", f: (P) => [...CEINT.pistolet(P), ...CEINT.couteau(P), ...CEINT.grenades(P), ...CEINT.gourde(P)] },
};
export const EPAULES = {
  aucune: { nom: "Sans", f: () => [] },
  plaques: { nom: "Épaulières", f: () => [[T(lisse(F.boite(0.17, 0.15, 0.16), 2, 0.4), { y: -0.09 }), "gilet"]] },
};
// drapeaux simplifiés : bandes [couleur, largeur] ou dessins
const patch = (pieces) => pieces.flatMap((p) => [-1].map((s) => [T(F.boite(p[2], p[3], 0.006), { x: p[0], y: p[1] - p[3] / 2, z: s * (0.077 + (p[5] || 0)) }), p[4]]));
const DRAPEAUX = {
  usa: [[0, -0.12, 0.085, 0.055, 0xe8e6df], ...[0, 1, 2, 3].map((i) => [0, -0.1 - i * 0.0143, 0.085, 0.0075, SANG, 0.002]), [0.024, -0.108, 0.037, 0.03, 0x26365f, 0.004]],
  france: [[0.028, -0.12, 0.028, 0.055, 0x24407f], [0, -0.12, 0.028, 0.055, 0xe8e6df], [-0.028, -0.12, 0.028, 0.055, SANG]],
  allemagne: [[0, -0.102, 0.085, 0.0185, 0x17171a], [0, -0.12, 0.085, 0.0185, SANG], [0, -0.138, 0.085, 0.0185, 0xd9a520]],
  royaumeuni: [[0, -0.12, 0.085, 0.055, 0x24346b], [0, -0.12, 0.085, 0.02, 0xe8e6df, 0.002], [0, -0.12, 0.022, 0.055, 0xe8e6df, 0.002], [0, -0.12, 0.085, 0.011, SANG, 0.004], [0, -0.12, 0.012, 0.055, SANG, 0.004]],
};
// brassard autour du bras gauche
const brassard = (c, y = -0.12, h = 0.07) => [T(cyl(0.071, h, 12), { y }), c];
export const INSIGNES = {
  drapeau: { nom: "Drapeau du pays", f: (P, U) => (U.drapeau ? patch(DRAPEAUX[U.drapeau]) : [brassard(0x6fae62, -0.11, 0.03)]) },
  medical: { nom: "Brassard médical", roles: ["medic"], f: () => [brassard(BLANC), ...[[0.016, 0.05], [0.05, 0.016]].map(([w, h]) => [T(F.boite(w, h, 0.008), { y: -0.12 - h / 2, z: -0.071 }), SANG])] },
  chef: { nom: "Brassard de chef", roles: ["leader"], f: () => [brassard(0xc79a35), brassard(0x2a2c28, -0.12, 0.016)] },
  aucun: { nom: "Sans insigne", f: () => [] },
};
export const EMPLACEMENTS = { coiffe: { nom: "Coiffe", choix: COIFFES }, visage: { nom: "Visage", choix: VISAGES }, sac: { nom: "Sac", choix: SACS }, gilet: { nom: "Gilet", choix: GILETS }, epaules: { nom: "Épaulières", choix: EPAULES }, ceinture: { nom: "Ceinture", choix: CEINTURES }, insigne: { nom: "Insigne", choix: INSIGNES } };

// ---------------------------------------------------------------- équipement par rôle
export const ROLES = {
  leader: { nom: "Chef d'escouade", t: { coiffe: "ecouteurs", sac: "radio", gilet: "standard", epaules: "aucune", visage: "rien", ceinture: "chargeurs", insigne: "chef" } },
  medic: { nom: "Médecin", t: { coiffe: "casque", sac: "medecin", gilet: "leger", epaules: "aucune", visage: "rien", ceinture: "gourde", insigne: "medical" } },
  engineer: { nom: "Génie", t: { coiffe: "ecran", sac: "genie", gilet: "standard", epaules: "aucune", visage: "rien", ceinture: "outils", insigne: "drapeau" } },
  gunner: { nom: "Mitrailleur", t: { coiffe: "lunettes", sac: "munitions", gilet: "lourd", epaules: "plaques", visage: "rien", ceinture: "pistolet", insigne: "drapeau" } },
  recon: { nom: "Tireur d'élite", t: { coiffe: "brousse", sac: "eclaireur", gilet: "leger", epaules: "aucune", visage: "peinture", ceinture: "couteau", insigne: "drapeau" } },
  rifleman: { nom: "Fusilier", t: { coiffe: "lunettes", sac: "assaut", gilet: "standard", epaules: "aucune", visage: "rien", ceinture: "grenades", insigne: "drapeau" } },
  grenadier: { nom: "Grenadier", t: { coiffe: "jvn", sac: "assaut", gilet: "lourd", epaules: "aucune", visage: "rien", ceinture: "grenades", insigne: "drapeau" } },
};
// certaines tenues et pièces sont réservées à une spécialité
export const permis = (x, role) => !!x && (!x.roles || x.roles.includes(role));
export const choixPour = (k, role) => Object.keys(EMPLACEMENTS[k].choix).filter((c) => permis(EMPLACEMENTS[k].choix[c], role));
export function valider(r, role) {
  if (!r) return {}; if (r.uniforme && !permis(UNIFORMES[r.uniforme], role)) return {};
  const o = {}; for (const k in r) if (k === "uniforme" ? UNIFORMES[r[k]] : k === "camo" ? CAMOS[r[k]] : permis(EMPLACEMENTS[k]?.choix[r[k]], role)) o[k] = r[k]; return o;
}
// casques variés du jeu (look.head) pour les simples soldats
const PAR_TETE = ["casque", "ecran", "lunettes", "ecouteurs", "brousse", "jvn", "casque", "ecran", "jvnbaissee"];
const parDefaut = (role) => (ROLES[role] || (role === "corpsman" ? ROLES.medic : role === "officer" ? ROLES.leader : ROLES.rifleman)).t;
// Tenue d'une unité : réglages du joueur (par rôle) puis équipement prévu pour le rôle
export function tenueDe(u, reglages) {
  const role = ROLES[u.role] ? u.role : u.role === "corpsman" ? "medic" : u.role === "officer" ? "leader" : "rifleman", t = { uniforme: "dropnauts", ...parDefaut(role) };
  if (u.side === "hostile") { t.visage = "rien"; t.insigne = role === "medic" ? "medical" : "aucun"; const l = u.look || {}; t.coiffe = role === "rifleman" ? ["casque", "casque", "ecran", "casque", "lunettes"][(l.head || 0) % 5] : t.coiffe; return t; }
  if (role === "rifleman" && u.look?.head != null) t.coiffe = PAR_TETE[u.look.head % PAR_TETE.length];
  if (u.look?.pads) t.epaules = "plaques";
  Object.assign(t, valider(reglages?.[role], role));
  return t;
}

// ---------------------------------------------------------------- formes d'une pièce : liste [maillage, couleur ou « M »]
export function pieceTenue(cle, P, U) {
  const [quoi, nom] = cle.split("."), P2 = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v]));
  const l = quoi === "forme" ? casques[nom](P2) : EMPLACEMENTS[quoi].choix[nom].f(P2, U);
  return l.map(([m, c]) => [m, typeof c === "string" && c !== M ? P[c] : c]);
}
// Pièces à dessiner pour une tenue : [clé, os]
export function morceauxTenue(t) {
  const U = fiche(idTenue(t)), o = [];
  if (!COIFFES[t.coiffe].nu) o.push(["forme." + U.casque, "tete"]);
  if (t.coiffe !== "casque") o.push(["coiffe." + t.coiffe, "tete"]);
  if (t.visage && t.visage !== "rien") o.push(["visage." + t.visage, "tete"]);
  if (t.ceinture && t.ceinture !== "rien") o.push(["ceinture." + t.ceinture, "poitrine"]);
  if (t.sac !== "aucun") o.push(["sac." + t.sac, "poitrine"]);
  if (t.gilet !== "aucun") o.push(["gilet." + t.gilet, "poitrine"]);
  if (t.epaules !== "aucune") o.push(["epaules." + t.epaules, "brasD"], ["epaules." + t.epaules, "brasG"]);
  if (t.insigne !== "aucun") o.push(["insigne." + t.insigne, "brasG"]);
  return o;
}
export const paletteDe = (base, U) => { const P = { ...base, ...U.c }; if (U.motif) P.treillis = M; return P; };
