// Soldat articulé : formes et squelette (poitrine, tête, bras, avant-bras, mains, cuisses, tibias, pieds).
// Les jambes viennent de demarche.js ; les mains suivent celles du jeu (arme, rechargement, grenade, pioche, caisse…).
// Indépendant de la version de Three.js : les classes sont récupérées sur les objets du jeu.
import * as F from "./formes.js?v=1.0.0";

// ---------------------------------------------------------------- couleurs (sRGB → linéaire, comme le jeu)
const lin = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => Math.pow(v / 255, 2.2));
export const PALETTE = { treillis: 0x5d6448, treillisSombre: 0x454a36, gilet: 0x3e4832, poche: 0x4a5439, casque: 0x4c5638, peau: 0xc49072, botte: 0x2b2620, arme: 0x22252a, armeClair: 0x3a3e44, sangle: 0x2f2c25, gants: 0x2c2a26, visiere: 0x1a1d22 };

// maillages colorés : liste de [maillage formes, couleur] → géométrie unique avec couleurs par sommet
function geometrie(C, morceaux) {
  const pos = [], nor = [], col = [], idx = [];
  for (const [m, hex] of morceaux) {
    const o = pos.length / 3, c = lin(hex);
    for (let i = 0; i < m.pos.length; i += 3) { pos.push(m.pos[i], m.pos[i + 1], m.pos[i + 2]); nor.push(m.nor[i], m.nor[i + 1], m.nor[i + 2]); const k = 0.92 + 0.08 * Math.sin(i * 0.37); col.push(c[0] * k, c[1] * k, c[2] * k); }
    for (const i of m.idx) idx.push(i + o);
  }
  const g = new C.Geometry();
  g.setAttribute("position", new C.Attribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new C.Attribute(new Float32Array(nor), 3));
  g.setAttribute("color", new C.Attribute(new Float32Array(col), 3));
  g.setIndex(idx);
  return g;
}
const T = F.transformer, PI2 = Math.PI / 2;
const lisse = (m, it = 2, f = 0.45) => F.lisser(m, { iterations: it, force: f });
const membre = (r1, r2, l, o = {}) => F.membre(r1, r2, l, { seg: 10, anneaux: 4, ...o });

// ---------------------------------------------------------------- proportions (même échelle que les soldats du jeu : hanches à 0,82 m)
export const DIM = { hanche: 0.82, ecartHanche: 0.1, cuisse: 0.4, tibia: 0.38, cheville: 0.06, epaule: 0.47, ecartEpaule: 0.235, bras: 0.27, avantBras: 0.25, cou: 0.58, tete: 0.67 };

// ---------------------------------------------------------------- géométries par os (calculées une fois par palette)
function pieces(P) {
  const D = DIM;
  const torse = [
    [T(lisse(F.biseau(0.2, 0.3, 0.16, 0.16)), { y: -0.06 }), P.treillisSombre],                                  // bassin
    [T(lisse(F.transition([{ x: 0.08, profil: F.profils.ellipse(0.3, 0.18, 14) }, { x: 0.3, profil: F.profils.ellipse(0.36, 0.22, 14) }, { x: 0.5, profil: F.profils.ellipse(0.36, 0.22, 14) }], { points: 14 }), 1, 0.3), { rz: PI2, x: 0, y: 0 }), P.treillis],  // tronc (le long de y)
    [T(lisse(F.biseau(0.28, 0.33, 0.32, 0.32), 1, 0.35), { y: 0.16 }), P.gilet],                                     // gilet pare-balles
    [T(F.plaqueChanfreinee(0.06, 0.1, 0.09, 0.015), { x: 0.16, y: 0.2, z: -0.1 }), P.poche], [T(F.plaqueChanfreinee(0.06, 0.1, 0.09, 0.015), { x: 0.16, y: 0.2, z: 0.0 }), P.poche], [T(F.plaqueChanfreinee(0.06, 0.1, 0.09, 0.015), { x: 0.16, y: 0.2, z: 0.1 }), P.poche],
    [T(lisse(F.biseau(0.16, 0.28, 0.3, 0.26), 1, 0.4), { x: -0.2, y: 0.18 }), P.poche],                              // sac
    [T(F.boite(0.36, 0.05, 0.34), { y: 0.02 }), P.sangle],                                                         // ceinturon
    [T(membre(0.045, 0.05, 0.09), { y: D.cou + 0.04 }), P.peau],                                // cou (repère de la poitrine)
  ];
  // la poitrine est le repère : y = 0 au bassin du jeu (0,82 m) ; tête en os séparé
  const tete = [
    [T(lisse(F.biseau(0.2, 0.19, 0.22, 0.22), 2, 0.5), { y: -0.1 }), P.peau],
    [T(F.revolution([[0, 0.17], [0.09, 0.15], [0.135, 0.09], [0.145, 0.03], [0.14, -0.005], [0.0, -0.005]], 14, { lisse: true }), { rx: -PI2, y: 0.03 }), P.casque],   // casque
    [T(F.boite(0.05, 0.05, 0.13), { x: 0.1, y: 0.02 }), P.visiere],                                                // lunettes / visière
    [T(F.boite(0.02, 0.1, 0.21), { y: -0.09 }), P.sangle],                                                          // jugulaire
  ];
  const brasH = [[membre(0.062, 0.052, D.bras), P.treillis], [T(lisse(F.boite(0.14, 0.13, 0.14), 1, 0.4), { y: -0.07 }), P.poche]];
  const avantBras = [[membre(0.052, 0.04, D.avantBras - 0.04), P.treillisSombre], [T(membre(0.04, 0.035, 0.04), { y: -D.avantBras + 0.05 }), P.gants]];
  const main = [[T(lisse(F.boite(0.07, 0.09, 0.08), 2, 0.4), { y: -0.07 }), P.gants], [T(membre(0.016, 0.014, 0.05), { x: 0.035, y: -0.04, rz: 0.6 }), P.gants]];
  const cuisse = [[membre(0.078, 0.06, D.cuisse), P.treillis], [T(F.plaqueChanfreinee(0.06, 0.12, 0.08, 0.02), { z: 0.075, y: -0.22 }), P.poche]];
  const tibia = [[membre(0.06, 0.045, D.tibia), P.treillis], [T(lisse(F.boite(0.06, 0.09, 0.09), 1, 0.4), { x: 0.055, y: -0.07 }), P.sangle]];   // genouillère
  const pied = [[T(lisse(F.biseau(0.26, 0.11, 0.1, 0.12), 2, 0.35), { x: 0.05, y: -0.06 }), P.botte], [T(F.boite(0.27, 0.02, 0.12), { x: 0.05, y: -0.065 }), P.sangle]];
  return { torse, tete, brasH, avantBras, main, cuisse, tibia, pied };
}

// Géométries d'une palette : { torse, tete, brasH, avantBras, main, cuisse, tibia, pied }
export function geometries(C, P) { const pc = pieces(P), g = {}; for (const k of Object.keys(pc)) g[k] = geometrie(C, pc[k]); return g; }
// Jambes unies des colons : la couleur vient de chaque colon (pantalon, bas de jambe, chaussures)
export function geometriesColon(C) {
  const B = 0xffffff;
  return {
    cuisse: geometrie(C, [[membre(0.092, 0.07, DIM.cuisse), B]]),
    tibia: geometrie(C, [[membre(0.07, 0.054, DIM.tibia), B]]),
    pied: geometrie(C, [[T(lisse(F.biseau(0.25, 0.11, 0.1, 0.12), 2, 0.35), { x: 0.05, y: -0.06 }), B]]),
  };
}

// Squelette (groupes seuls, hors de la scène) ; morceaux = liste [nom de géométrie, groupe]
export function squelette(C) {
  const D = DIM, G = () => new C.Group(), os = { racine: G() }, morceaux = [];
  os.racine.matrixAutoUpdate = false;
  os.poitrine = G(); os.racine.add(os.poitrine); morceaux.push(["torse", os.poitrine]);
  os.tete = G(); os.tete.position.set(0.01, D.tete, 0); os.poitrine.add(os.tete); morceaux.push(["tete", os.tete]);
  for (const s of ["D", "G"]) {
    const ep = G(); ep.position.set(0, D.epaule, s === "G" ? -D.ecartEpaule : D.ecartEpaule); os.poitrine.add(ep);
    const b = G(); ep.add(b); const c = G(); c.position.y = -D.bras; b.add(c); const m = G(); m.position.y = -D.avantBras; c.add(m);
    morceaux.push(["brasH", b], ["avantBras", c], ["main", m]);
    os["epaule" + s] = ep; os["bras" + s] = b; os["coude" + s] = c; os["main" + s] = m;
  }
  return { os, morceaux };
}

const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// Haut du corps : mains = [[x,y,z] droite, [x,y,z] gauche] dans le repère de la poitrine
export function poserHaut(os, mains, e) {
  const D = DIM, V = os.brasD.position.constructor, va = os._va || (os._va = new V(0, -1, 0)), t1 = os._t1 || (os._t1 = new V()), t2 = os._t2 || (os._t2 = new V());
  os.poitrine.rotation.set(0, 0, 0);
  os.tete.rotation.set(0, e.regard || 0, e.hoche || 0);
  for (let i = 0; i < 2; i++) {
    const s = i ? "G" : "D", cote = i ? -1 : 1, c = mains[i], ep = os["epaule" + s].position;
    const dx = c[0] - ep.x, dy = c[1] - ep.y, dz = c[2] - ep.z, l1 = D.bras, l2 = D.avantBras + 0.03;
    let d = Math.hypot(dx, dy, dz) || 1e-5; const u = [dx / d, dy / d, dz / d]; d = Math.min(l1 + l2 - 1e-3, Math.max(0.1, d));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let p = [-0.45, -1, cote * 0.75]; const pu = p[0] * u[0] + p[1] * u[1] + p[2] * u[2];
    p = [p[0] - pu * u[0], p[1] - pu * u[1], p[2] - pu * u[2]]; const pn = Math.hypot(...p) || 1; p = p.map((x) => x / pn);
    const E = [a * u[0] + h * p[0], a * u[1] + h * p[1], a * u[2] + h * p[2]], bras = os["bras" + s], coude = os["coude" + s];
    bras.quaternion.setFromUnitVectors(va, t1.set(E[0] / l1, E[1] / l1, E[2] / l1));
    const H = [u[0] * d - E[0], u[1] * d - E[1], u[2] * d - E[2]], hn = Math.hypot(...H) || 1;
    t2.set(H[0] / hn, H[1] / hn, H[2] / hn).applyQuaternion(bras.quaternion.clone().invert());
    coude.quaternion.setFromUnitVectors(va, t2);
    os["main" + s].rotation.set(0, 0, -0.2);
  }
  // touché / chute : choc, puis buste, tête et bras inertes
  if (e.chute > 0) {
    const c = e.chute, cote = e.coteChute || 1;
    const choc = smooth(c / 0.06) * (1 - smooth((c - 0.06) / 0.16)), lache = smooth((c - 0.07) / 0.33), inerte = smooth((c - 0.05) / 0.2);
    const amorti = c > 0.78 ? Math.exp(-(c - 0.78) * 30) * Math.sin((c - 0.78) * 70) : 0, aplat = smooth((c - 0.58) / 0.3);
    os.poitrine.rotation.z = 0.3 * choc - 0.5 * lache * (1 - aplat) + 0.06 * amorti;
    os.poitrine.rotation.x = 0.28 * cote * lache * (1 - 0.7 * aplat);
    os.tete.rotation.set(0.35 * cote * lache, 0.4 * cote * lache, 0.55 * choc - 0.45 * lache * (1 - 0.6 * aplat) + 0.15 * amorti);
    for (const sd of ["G", "D"]) {
      const sg = sd === "D" ? 1 : -1, b = os["bras" + sd], qi = b.quaternion.clone();
      b.rotation.set(sg * (0.25 + 0.5 * lache) * (sd === "G" ? 1 : 0.6), 0, 1.1 * choc + (sd === "D" ? 0.35 : -0.2) * lache * (1 - aplat) + 0.25 * amorti);
      const cible = b.quaternion.clone(); b.quaternion.copy(qi.slerp(cible, inerte));
      const co = os["coude" + sd], qc = co.quaternion.clone(); co.rotation.set(0, 0, 0.25 + 0.4 * lache * (1 - 0.6 * aplat)); const cc = co.quaternion.clone(); co.quaternion.copy(qc.slerp(cc, inerte));
      os["main" + sd].rotation.set(0, 0, -0.4 * lache);
    }
  }
}
