// Soldat articulé : squelette (bassin, colonne, poitrine, cou, tête, épaules, bras, avant-bras, mains, cuisses, tibias, pieds)
// et animations procédurales (marche, course, visée, tir, rechargement, accroupi, chute).
// Indépendant de la version de Three.js : les classes (Group, Mesh, BufferGeometry, BufferAttribute) et le matériau sont fournis.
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
function pieces(P, arme) {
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
  return { torse, tete, brasH, avantBras, main, cuisse, tibia, pied, arme: armeMorceaux(P, arme) };
}
// Arme (axe +x vers l'avant ; poignée à l'origine) : fusil, mitrailleuse ou fusil de précision
function armeMorceaux(P, type) {
  const A = P.arme, B = P.armeClair, out = [];
  const tube = (x0, l, r, c) => out.push([T(F.prisme(r, l, 8), { rz: -PI2, x: x0 }), c]);
  out.push([T(F.plaqueChanfreinee(0.34, 0.08, 0.06, 0.012), { x: 0.06, y: 0.0 }), A]);                 // boîtier
  out.push([T(F.biseau(0.06, 0.035, 0.11, 0.11), { y: -0.1, x: -0.02, rz: 0.25 }), A]);              // poignée pistolet
  out.push([T(F.extrusion([[-0.3, 0.02], [-0.1, 0.04], [-0.1, 0.08], [-0.32, 0.07], [-0.34, -0.03], [-0.28, -0.04]], 0.05, { chanfrein: 0.01 })), B]);   // crosse
  if (type === "mg") {
    out.push([T(F.plaqueChanfreinee(0.3, 0.09, 0.09, 0.015), { x: 0.32, y: 0.0 }), B]); tube(0.45, 0.55, 0.018, A);
    out.push([T(F.plaqueChanfreinee(0.14, 0.13, 0.1, 0.02), { x: 0.12, y: -0.14, z: 0.06 }), B]);  // boîte de bande
    out.push([T(F.segment([0.7, -0.02, 0], [0.75, -0.2, 0.06], 0.008, 4), {}), A], [T(F.segment([0.7, -0.02, 0], [0.75, -0.2, -0.06], 0.008, 4), {}), A]);   // bipied
  } else if (type === "marksman") {
    out.push([T(F.plaqueChanfreinee(0.28, 0.06, 0.06, 0.012), { x: 0.34, y: 0.01 }), B]); tube(0.48, 0.45, 0.012, A);
    out.push([T(F.prisme(0.025, 0.3, 10), { rz: -PI2, x: 0.02, y: 0.1 }), A]);                     // lunette
  } else {
    out.push([T(F.plaqueChanfreinee(0.26, 0.065, 0.065, 0.012), { x: 0.32, y: 0.0 }), B]); tube(0.45, 0.22, 0.012, A);
    out.push([T(F.biseau(0.06, 0.035, 0.13, 0.1), { x: 0.1, y: -0.13, rz: -0.15 }), A]);            // chargeur
    out.push([T(F.plaqueChanfreinee(0.1, 0.04, 0.04, 0.008), { x: 0.08, y: 0.07 }), A]);             // optique
  }
  return out;
}

// ---------------------------------------------------------------- IK à deux os : renvoie (angle épaule/hanche, angle coude/genou) dans un plan
function ik2(l1, l2, dx, dy) {
  const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, Math.hypot(dx, dy)));
  const a2 = Math.PI - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2));
  const a1 = Math.atan2(dy, dx) + Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return [a1, a2];
}
// variante « coude en bas » (le coude passe sous la ligne épaule → main)
function ik2b(l1, l2, dx, dy) {
  const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, Math.hypot(dx, dy)));
  const a2 = Math.PI - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2));
  const a1 = Math.atan2(dy, dx) - Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return [a1, a2];
}
const lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- construction
const CACHE = new Map();   // géométries partagées entre soldats (même palette, même arme)
export function construireSoldat(C, P = PALETTE, arme = "rifle") {
  const cle = JSON.stringify(P) + "|" + arme, D = DIM;
  let geo = CACHE.get(cle);
  if (!geo) { const pc = pieces(P, arme); geo = {}; for (const k of Object.keys(pc)) geo[k] = geometrie(C, pc[k]); CACHE.set(cle, geo); }
  const G = () => new C.Group(), M = (g) => { const m = new C.Mesh(g, C.materiau); m.castShadow = false; m.receiveShadow = false; return m; };
  const os = {};
  // haut du corps (repère : bassin du jeu, y = 0 à 0,82 m) : poitrine, tête, bras, arme
  os.haut = G();
  os.poitrine = G(); os.haut.add(os.poitrine); os.poitrine.add(M(geo.torse));
  os.tete = G(); os.tete.position.set(0.01, D.tete, 0); os.poitrine.add(os.tete); os.tete.add(M(geo.tete));
  os.arme = G(); os.poitrine.add(os.arme); os.arme.add(M(geo.arme));
  for (const s of ["G", "D"]) {
    const z = s === "G" ? -D.ecartEpaule : D.ecartEpaule;
    const ep = G(); ep.position.set(0, D.epaule, z); os.poitrine.add(ep);
    const b = G(); ep.add(b); b.add(M(geo.brasH));
    const c = G(); c.position.y = -D.bras; b.add(c); c.add(M(geo.avantBras));
    const m = G(); m.position.y = -D.avantBras; c.add(m); m.add(M(geo.main));
    os["epaule" + s] = ep; os["bras" + s] = b; os["coude" + s] = c; os["main" + s] = m;
  }
  // jambes (repère : hanche)
  for (const s of ["G", "D"]) {
    const h = G(); h.position.set(0, 0, s === "G" ? -D.ecartHanche : D.ecartHanche);
    const cu = G(); h.add(cu); cu.add(M(geo.cuisse));
    const ge = G(); ge.position.y = -D.cuisse; cu.add(ge); ge.add(M(geo.tibia));
    const pi = G(); pi.position.y = -D.tibia; ge.add(pi); pi.add(M(geo.pied));
    os["hanche" + s] = h; os["cuisse" + s] = cu; os["genou" + s] = ge; os["pied" + s] = pi;
  }
  return { os, poser: (e) => poser(os, e) };
}

// ---------------------------------------------------------------- pose : e = état d'animation
// e : { cuisseG, cuisseD (angle avant/arrière du jeu, rad, + = vers l'avant), vitesse (m/s), accroupi (0-1), visee (0-1),
//       recul (0-1), recharge (0-1 ou -1), regard (lacet tête), t (temps) }
const AXE = { x: 1, y: 0, z: 0 };
export function poser(os, e) {
  const D = DIM, t = e.t || 0, v = e.vitesse || 0, ac = e.accroupi || 0;
  const course = smooth((v - 2.2) / 1.8);
  // ---- jambes : angle de cuisse donné (jeu) + genou calculé (flexion pendant le balancement et à l'appui), pied à plat
  for (const s of ["G", "D"]) {
    const th = (s === "G" ? e.cuisseG : e.cuisseD) || 0, prev = os["_p" + s] ?? th, d = th - prev; os["_p" + s] = th;
    const avance = d > 1e-4 ? 1 : d < -1e-4 ? 0 : (os["_a" + s] ?? 0); os["_a" + s] = avance;
    const ampl = Math.max(0.15, Math.abs(th));
    let genou = 0.06 + (avance ? (0.55 + 0.55 * course) * smooth((0.35 - th / ampl * 0.6)) : 0.12 * smooth(1 - Math.abs(th) * 3)) * smooth(v / 0.6);
    let cuisse = e.jambesHeritees ? 0 : th;      // dans le jeu, la cuisse suit déjà l'angle de la jambe du jeu
    if (ac > 0) {   // accroupi : genou gauche au sol, droit plié
      cuisse = lerp(cuisse, s === "G" ? 0.25 : 1.35, ac); genou = lerp(genou, s === "G" ? 1.65 : 1.9, ac);
    }
    os["cuisse" + s].rotation.z = cuisse; os["genou" + s].rotation.z = -genou; os["pied" + s].rotation.z = genou - (e.jambesHeritees ? th : cuisse) - (ac > 0 && s === "G" ? 0.9 * ac : 0);
  }
  // ---- buste : légère torsion et balancement à la marche, penché en course, souffle au repos
  const phase = (e.cuisseG || 0) - (e.cuisseD || 0);
  os.poitrine.rotation.y = -0.12 * phase * (1 - e.visee * 0.7);
  os.poitrine.rotation.z = -0.08 * course - 0.12 * ac + 0.012 * Math.sin(t * 1.6);
  os.poitrine.position.y = -0.02 * Math.abs(Math.sin(phase * 2)) * smooth(v / 0.5);
  os.tete.rotation.y = (e.regard || 0) - os.poitrine.rotation.y * 0.8;
  os.tete.rotation.z = -os.poitrine.rotation.z * 0.6 + (e.visee ? -0.05 : 0);
  // ---- arme : épaulée (visée) ou au bas (prêt), recul au tir, inclinée pendant le rechargement
  const vi = e.visee || 0, rl = e.recharge ?? -1, rk = rl >= 0 ? Math.sin(Math.PI * Math.min(1, rl)) : 0, rec = e.recul || 0;
  const pBas = { x: 0.3, y: 0.16, z: 0.07, rz: -0.5, ry: 0.3 }, pHaut = { x: 0.34, y: 0.43, z: 0.11, rz: 0, ry: 0.04 };
  const bal = 0.04 * Math.sin(phase * 2) * smooth(v / 0.5) * (1 - vi);
  if (!e.armeLibre) {
  os.arme.position.set(lerp(pBas.x, pHaut.x, vi) - 0.05 * rec + 0.04 * rk, lerp(pBas.y, pHaut.y, vi) + bal - 0.08 * rk, lerp(pBas.z, pHaut.z, vi));
    os.arme.rotation.set(0.5 * rk, lerp(pBas.ry, pHaut.ry, vi), lerp(pBas.rz, pHaut.rz, vi) + 0.08 * rec + 0.3 * rk);
  }
  os.arme.updateMatrix?.();
  // ---- bras : IK vers la poignée (main droite) et le garde-main (main gauche) ; main gauche au chargeur pendant le rechargement
  const pointArme = (x, y, z) => { const a = os.arme, cy = Math.cos(a.rotation.y), sy = Math.sin(a.rotation.y), cz = Math.cos(a.rotation.z), sz = Math.sin(a.rotation.z);
    let px = x * cz - y * sz, py = x * sz + y * cz, pz = z; const qx = px * cy + pz * sy, qz = -px * sy + pz * cy; return [a.position.x + qx, a.position.y + py, a.position.z + qz]; };
  const cibleD = pointArme(-0.02, -0.06, 0);
  let cibleG = pointArme(0.36, -0.03, 0);
  if (rk > 0) { const ch = pointArme(0.1, -0.2, 0), sac = [0.12, 0.1, -0.18]; const u = Math.min(1, rl) < 0.5 ? smooth(rl * 2) : smooth((1 - rl) * 2); cibleG = [lerp(cibleG[0], lerp(ch[0], sac[0], u), smooth(rk * 2)), lerp(cibleG[1], lerp(ch[1], sac[1], u), smooth(rk * 2)), lerp(cibleG[2], lerp(ch[2], sac[2], u), smooth(rk * 2))]; }
  // IK à deux os avec « pôle » : le coude part vers le bas et vers l'extérieur, pour que les bras restent hors du buste
  const V = os.brasD.position.constructor, va = new V(0, -1, 0);
  for (const [s, c] of [["D", cibleD], ["G", cibleG]]) {
    const cote = s === "D" ? 1 : -1, ep = os["epaule" + s].position;
    const dx = c[0] - ep.x, dy = c[1] - ep.y, dz = c[2] - ep.z, l1 = D.bras, l2 = D.avantBras - 0.02;
    let d = Math.hypot(dx, dy, dz); const u = [dx / d, dy / d, dz / d]; d = Math.min(l1 + l2 - 1e-3, Math.max(0.12, d));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let p = [-0.25, -1, cote * 1.1]; const pu = p[0] * u[0] + p[1] * u[1] + p[2] * u[2];
    p = [p[0] - pu * u[0], p[1] - pu * u[1], p[2] - pu * u[2]]; const pn = Math.hypot(...p) || 1; p = p.map((x) => x / pn);
    const E = [a * u[0] + h * p[0], a * u[1] + h * p[1], a * u[2] + h * p[2]];            // coude (relatif à l'épaule)
    const bras = os["bras" + s], coude = os["coude" + s];
    bras.quaternion.setFromUnitVectors(va, new V(E[0] / l1, E[1] / l1, E[2] / l1));
    // direction coude → main exprimée dans le repère du bras
    const H = [u[0] * d - E[0], u[1] * d - E[1], u[2] * d - E[2]], hn = Math.hypot(...H) || 1;
    const loc = new V(H[0] / hn, H[1] / hn, H[2] / hn).applyQuaternion(bras.quaternion.clone().invert());
    coude.quaternion.setFromUnitVectors(va, loc);
    os["main" + s].rotation.set(0, 0, -0.3);
  }
  // ---- touché / chute : choc (buste et tête rejetés), genoux qui lâchent, buste qui s'affaisse, bras inertes
  if (e.chute > 0) {
    const c = e.chute, cote = e.coteChute || 1;
    const choc = smooth(c / 0.06) * (1 - smooth((c - 0.06) / 0.16));
    const lache = smooth((c - 0.07) / 0.33), inerte = smooth((c - 0.05) / 0.2);
    const amorti = c > 0.78 ? Math.exp(-(c - 0.78) * 30) * Math.sin((c - 0.78) * 70) : 0;
    if (!e.jambesHeritees) for (const sd of ["G", "D"]) {
      const g = sd === "G", cu = os["cuisse" + sd].rotation.z, ge = -os["genou" + sd].rotation.z;
      const pose = smooth((c - 0.58) / 0.3);   // une fois au sol, les jambes se détendent
      const cuF = lerp(lerp(cu, g ? 1.25 : 0.85, lache), g ? 0.42 : 0.62, pose), geF = lerp(lerp(ge, g ? 2.05 : 1.55, lache), g ? 0.35 : 0.75, pose);
      os["cuisse" + sd].rotation.z = cuF; os["genou" + sd].rotation.z = -geF; os["pied" + sd].rotation.z = lerp(lerp(geF - cuF, 0.6, lache), -0.9, pose);
      os["cuisse" + sd].rotation.x = (g ? -0.12 : 0.18) * lache;
    }
    const aplat = smooth((c - 0.58) / 0.3);
    os.poitrine.rotation.z = lerp(os.poitrine.rotation.z, 0, inerte) + 0.3 * choc - 0.5 * lache * (1 - 0.75 * aplat) + 0.06 * amorti;
    os.poitrine.rotation.x = 0.28 * cote * lache;
    os.poitrine.position.y = 0;
    os.tete.rotation.set(0.35 * cote * lache, 0.4 * cote * lache, 0.55 * choc - 0.45 * lache + 0.15 * amorti);
    for (const sd of ["G", "D"]) {        // bras : projetés au choc puis inertes, ballants
      const sg = sd === "D" ? 1 : -1, b = os["bras" + sd];
      const qi = b.quaternion.clone();
      b.rotation.set(sg * (0.25 + 0.5 * lache) * (sd === "G" ? 1 : 0.6), 0, 1.1 * choc + (sd === "D" ? 0.35 : -0.2) * lache + 0.25 * amorti);
      b.quaternion.slerp ? b.quaternion.copy(qi.slerp(b.quaternion, inerte)) : 0;
      const qc = os["coude" + sd].quaternion.clone(); os["coude" + sd].rotation.set(0, 0, 0.25 + 0.4 * lache);
      os["coude" + sd].quaternion.copy(qc.slerp(os["coude" + sd].quaternion, inerte));
      os["main" + sd].rotation.set(0, 0, -0.5 * lache);
    }
    return { baisse: 0.5 * lache, lache, choc, amorti };
  }
  // ---- descente du bassin (accroupi) : renvoyée pour que l'appelant baisse le haut du corps
  return { baisse: 0.36 * ac + 0.015 * Math.abs(Math.sin(phase * 2)) * smooth(v / 0.5) };
}
