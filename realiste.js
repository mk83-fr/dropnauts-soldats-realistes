// Soldat réaliste : pièces sculptées (modele.js) habillées aux couleurs de la tenue, en trois niveaux de détail.
// Repère des pièces : celui du squelette de soldat.js (x = avant, y = haut, z = côté droit).
import { MODELE } from "./modele.js?v=1.5.0";
import { TAILLE, BANDE, COIFFES, UNIFORMES, fiche, idTenue, pieceTenue, densite } from "./tenues.js?v=1.5.0";
import { PALETTE, geometrie } from "./soldat.js?v=1.5.0";

const lin = (v) => Math.pow(v / 255, 2.2), LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i)), rgb = (h) => [LIN[(h >> 16) & 255], LIN[(h >> 8) & 255], LIN[h & 255]];
const octets = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const FIXE = { noir: 0x1d1f21, blanc: 0xdcd9cf, rouge: 0xa8281f, or: 0xb9923f, metal: 0x6d7276, bois: 0x7a5c3a, cuir: 0x6a482b, jaune: 0xd9a92b, orange: 0xd8862a, pain: 0xc9c2a4, reflet: 0xd5d8ce, laiton: 0xa9823a, cagoule: 0x1c1d20, grenade: 0x3d472a, verre: 0x2b3338, verre_clair: 0x7fa8a4, verre_vert: 0x3f7d5a, jvn: 0x57a066, lampe: 0xfff0c0 };
// pièces cachées sous une combinaison intégrale
const DESSOUS = new Set(["genouillere", "sangles_genou", "cargo", "poche", "ceinturon", "col"]);
const PEAU = new Set(["peau", "cou"]);
// teintes de peau du jeu, rapportées à celle du modèle sculpté
export const TEINTES = [0xe2bc9a, 0xc99a7a, 0x9c7a5e, 0x7a5840, 0x553d2e, 0xf0d0b6, 0xb38a6a, 0x3e2a1e].map((h) => { const a = rgb(h), b = rgb(0xcf9f80); return Float32Array.from(a, (v, i) => Math.min(1.35, v / b[i])); });

const lus = new Map();
function lire(p, lod) {
  let k = lod; while (k > 0 && p.lods[k] === null) k--; const q = p.lods[k]; if (!q) return null;
  let r = lus.get(q); if (r) return r;
  const v = new Int16Array(octets(q.v)), n = new Int8Array(octets(q.n)), c = new Uint8Array(octets(q.c));
  r = { t: new Uint16Array(octets(q.t)), pos: Float32Array.from(v, (x) => (x / 32767) * q.s), nor: Float32Array.from(n, (x) => x / 127), col: Float32Array.from(c, (x) => LIN[x]) };
  lus.set(q, r); return r;
}
// groupes de pièces portés dans une tenue
export function groupes(t) {
  const U = fiche(idTenue(t)), g = ["peau", "corps"], ajoute = (k) => { if (MODELE[k]) g.push(k); };
  if (!COIFFES[t.coiffe]?.nu) ajoute("coiffe.casque"); if (t.coiffe !== "casque") ajoute("coiffe." + t.coiffe);
  for (const k of ["visage", "sac", "gilet", "epaules", "ceinture", "insigne"]) if (t[k]) ajoute(k + "." + t[k]);
  if (U.plus) ajoute("plus." + U.plus); return g;
}
// liste des morceaux à dessiner : { cle, os } ; les membres existent en deux versions, droite (D) et gauche (G, symétrique)
const PAIRES = { brasH: "bras", avantBras: "coude", main: "main", cuisse: "cuisse", tibia: "tibia", pied: "pied" };
// (les pièces portées sur un même os sont réunies en un seul morceau : moins d'appels de dessin)
export function morceaux(t) {
  const o = [], U = fiche(idTenue(t)), par = new Map(), mettre = (os, cote, g) => { const k = os + "|" + cote; if (!par.has(k)) par.set(k, []); par.get(k).push(g); };
  for (const g of groupes(t)) {
    const os = new Set(MODELE[g === "peau" ? "corps" : g].filter((p) => PEAU.has(p.nom) === (g === "peau")).map((p) => p.os));
    for (const k of os) if (g === "peau") o.push({ cle: "peau|" + k, os: k === "torse" ? "poitrine" : k }); else if (!PAIRES[k]) mettre(k, "", g); else for (const s of g.startsWith("insigne.") ? ["G"] : ["D", "G"]) mettre(k, s, g);
  }
  for (const [k, l] of par) { const [os, cote] = k.split("|"); o.push({ cle: l.join("+") + "|" + os + (cote ? "|" + cote : ""), os: cote ? PAIRES[os] + cote : os === "torse" ? "poitrine" : os }); }
  if (t.insigne === "drapeau" && U.drapeau) o.push({ cle: "ancien|insigne.drapeau", os: "brasG" });
  if (t.coiffe === "feuillage") o.push({ cle: "ancien|coiffe.feuillage", os: "tete" });
  if (U.corps) for (const k in U.corps) if (!PAIRES[k]) o.push({ cle: "filet|" + k, os: "poitrine" }); else for (const s of ["D", "G"]) o.push({ cle: "filet|" + k, os: PAIRES[k] + s });
  return o;
}
const ECH = 2.1, H0 = BANDE / TAILLE + 0.02, UNI = BANDE / TAILLE / 2;
// géométrie d'un morceau aux couleurs de la palette P ; camo = la matière porte l'image du motif
export function fabriquer(C, cle, lod, P, U, camo) {
  const [g, os, cote] = cle.split("|");
  if (g === "ancien" || g === "filet") { densite([1, 0.4, 0.25][lod]); try { return geometrie(C, g === "ancien" ? pieceTenue(os, P, U) : U.corps[os](P, U), camo); } finally { densite(1); } }
  const miroir = cote && (os === "main") !== (cote === "G"), pos = [], nor = [], col = [], uv = [], ix = [];
  for (const grp of g.split("+")) MODELE[grp === "peau" ? "corps" : grp].forEach((p, q) => {
    if (p.os !== os || PEAU.has(p.nom) !== (grp === "peau")) return; if (grp === "corps" && DESSOUS.has(p.nom) && (U?.plus === "chimique" || U?.plus === "demineur")) return; const m = lire(p, lod); if (!m) return;
    let c = p.mat === "M" ? P.treillis : p.mat === "C" ? P.casque : p.mat === "foulard" ? P.sangle : p.mat === "beret" ? U?.beret || 0x3b4a2c : P[p.mat] ?? FIXE[p.mat] ?? 0x333333;
    const tissu = c === "M" && camo; if (c === "M") c = PALETTE.treillis; const T = p.mat === "peint" || tissu ? [1, 1, 1] : rgb(c), o = pos.length / 3, N = m.pos.length / 3;
    if (!tissu) {
      for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { pos.push(m.pos[i * 3 + k]); nor.push(m.nor[i * 3 + k]); col.push(m.col[i * 3 + k] * T[k]); } uv.push(0.5, UNI); }
      for (const t of m.t) ix.push(o + t); return;
    }
    // tissu camouflé : dépliage à plat selon la face dominante ; un sommet partagé par deux faces différentes est dédoublé
    const min = [9, 9, 9]; for (let i = 0; i < m.pos.length; i++) min[i % 3] = Math.min(min[i % 3], m.pos[i]);
    const dx = (q * 0.37 + os.length * 0.13) % 1, cale = (a, v, bas) => { const w = (v - min[a]) * ECH + dx * (bas ? 2.3 : 1.7); if (!bas) return w; const l = 0.99 - H0, f = (w / l) % 2; return H0 + (f > 1 ? 2 - f : f) * l; }, vus = new Map();
    for (let t = 0; t < m.t.length; t += 3) {
      let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { const i = m.t[t + k] * 3; nx += m.nor[i]; ny += m.nor[i + 1]; nz += m.nor[i + 2]; } nx = Math.abs(nx); ny = Math.abs(ny) * 0.8; nz = Math.abs(nz);
      const f = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2, ax = f === 2 ? 0 : 2, ay = f === 1 ? 0 : 1;
      for (let k = 0; k < 3; k++) {
        const i = m.t[t + k], e = i * 3 + f; let j = vus.get(e);
        if (j === undefined) { j = pos.length / 3; vus.set(e, j); for (let h = 0; h < 3; h++) { pos.push(m.pos[i * 3 + h]); nor.push(m.nor[i * 3 + h]); col.push(m.col[i * 3 + h]); } uv.push(cale(ax, m.pos[i * 3 + ax], false), cale(ay, m.pos[i * 3 + ay], true)); }
        ix.push(j);
      }
    }
  });
  if (!ix.length) return null;
  if (miroir) { for (let i = 2; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; } for (let i = 0; i < ix.length; i += 3) { const a = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = a; } }
  const G = new C.Geometry(); for (const [n, d, s] of [["position", pos, 3], ["normal", nor, 3], ["color", col, 3], ...(camo ? [["uv", uv, 2]] : [])]) G.setAttribute(n, new C.Attribute(new Float32Array(d), s));
  G.setIndex(ix); return G;
}
export const estPeau = (cle) => cle.startsWith("peau|");

// oriente une main dans le repère du buste : doigts = direction des doigts, paume = côté vers lequel ils se ferment
export function orienterMain(os, cote, d, p) {
  const m = os["main" + cote], b = os["bras" + cote], c = os["coude" + cote], Mt = os.racine.matrix.constructor, Q = b.quaternion.constructor, V = b.position.constructor;
  const t = os._om || (os._om = { x: new V(), y: new V(), z: new V(), m: new Mt(), q: new Q(), r: new Q() });
  t.y.set(-d[0], -d[1], -d[2]).normalize(); t.x.set(p[0], p[1], p[2]).addScaledVector(t.y, -(p[0] * t.y.x + p[1] * t.y.y + p[2] * t.y.z)).normalize(); t.z.crossVectors(t.x, t.y);
  t.q.setFromRotationMatrix(t.m.makeBasis(t.x, t.y, t.z)); t.r.copy(b.quaternion).multiply(c.quaternion).invert(); m.quaternion.copy(t.r).multiply(t.q);
}
// prise de l'arme : poignets et orientation des deux mains, d'après les points tenus et l'axe de l'arme (repère du buste)
export function prise(poignee, garde, dir, haut) {
  const c = [dir[1] * haut[2] - dir[2] * haut[1], dir[2] * haut[0] - dir[0] * haut[2], dir[0] * haut[1] - dir[1] * haut[0]];   // vers la droite
  const f = (a, b, k, l, m) => [0, 1, 2].map((i) => a[i] * k + b[i] * l + (m || 0) * c[i]);
  const dg = f(dir, haut, 0.93, -0.3, 0.12), dd = f(dir, haut, 0.62, 0.05, -0.78), pd = haut, l = (p, d, q, a, b) => [0, 1, 2].map((i) => p[i] - d[i] * a - q[i] * b);
  return { G: { poignet: l(poignee, dg, c, 0.066, 0.02), doigts: dg, paume: c }, D: { poignet: l(garde, dd, pd, 0.06, 0.026), doigts: dd, paume: pd } };
}
