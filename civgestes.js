// Applique un geste (gestes.js) au squelette des personnages 3D (civils et colons), par cinématique inverse.
import { OUTILS } from "./outils.js?v=1.8.0";
import { matBuste, matOutil, APLAT, poignet, tenue } from "./gestes.js?v=1.8.0";
import { mat, mul } from "./membres.js?v=1.5.3";

const ALLONGE = 0.095;   // du poignet au creux de la main
export function nouveauPantin(r, K) {
  const V = r.root.position.constructor, Q = r.root.quaternion.constructor, M = r.root.matrix.constructor, b = {};
  r.root.traverse((o) => { if (o.isBone) b[o.name.replace(/[._ ]/g, "")] = o; });
  for (const n of ["Body", "Abdomen", "Torso", "Neck", "Head", "UpperArmL", "LowerArmL", "WristL", "UpperArmR", "LowerArmR", "WristR", "UpperLegL", "LowerLegL", "UpperLegR", "LowerLegR", "FootL", "FootR"]) if (!b[n]) throw new Error("os manquant : " + n);
  const doigts = []; for (const s of ["L", "R"]) for (const d of ["Index", "Middle", "Ring", "Pinky"]) for (const i of [1, 2, 3]) if (b[d + i + s]) doigts.push([b[d + i + s], i === 1 ? -0.12 : i === 2 ? -1.35 : -1.15, s, b[d + i + s].quaternion.clone()]);
  const z = { b, doigts, V, Q, M, K, t: { a: new V(), b: new V(), c: new V(), d: new V(), e: new V(), p: new V(), q: new Q(), r: new Q(), s: new Q(), m: new M() }, tors: mat(), mo: mat(), outils: {}, pied: null, os: [b.Body, b.Hips, b.Abdomen, b.Torso, b.Chest, b.Neck, b.Head, b.ShoulderL, b.ShoulderR, b.UpperArmL, b.LowerArmL, b.WristL, b.UpperArmR, b.LowerArmR, b.WristR, b.UpperLegL, b.LowerLegL, b.UpperLegR, b.LowerLegR, b.FootL, b.FootR].filter(Boolean) };
  z.q0 = z.os.map(() => new Q()); z.p0 = z.os.map(() => new V());
  return z;
}
const MOD = new Set(["Body", "FootL", "FootR"]);
// repère du corps (x avant, z droite) → repère du personnage (x gauche, z avant)
const vers = (v, p, k = 1) => v.set(-p[2] * k, p[1] * k, p[0] * k);

// mesures prises une fois sur la pose debout : longueur des tibias, place des pieds sous la cheville
function mesurer(r, z) {
  const { b, V, Q } = z, I = new z.M(); z.pied = {};
  for (const s of ["L", "R"]) {
    const g = b["LowerLeg" + s], f = b["Foot" + s], a = new V().setFromMatrixPosition(g.matrixWorld), y = new V().setFromMatrixColumn(g.matrixWorld, 1).normalize(), p = new V().setFromMatrixPosition(f.matrixWorld);
    const l = Math.max(0.3, y.dot(new V().copy(p).sub(a))), ch = new V().copy(a).addScaledVector(y, l), q = f.getWorldQuaternion(new Q());
    const av = new V(0, 1, 0).applyQuaternion(q), cap = Math.atan2(av.x, av.z), dr = new Q().setFromAxisAngle(new V(0, 1, 0), -cap);
    z.pied[s] = { l, q: dr.clone().multiply(q), d: new V().copy(p).sub(ch).applyQuaternion(dr), y: ch.y };
  }
  z.cuisse = new V().setFromMatrixPosition(b.UpperLegL.matrixWorld).distanceTo(new V().setFromMatrixPosition(b.LowerLegL.matrixWorld));
  const h = z.cuisse + z.pied.L.l + z.pied.L.y; z.k = h / 0.84; z.dy = (new V().setFromMatrixPosition(b.UpperArmL.matrixWorld).y + new V().setFromMatrixPosition(b.UpperArmR.matrixWorld).y) / 2 - 1.29 * z.k;       // taille du personnage rapportée au corps de référence
}
function monde(z, os, q) { const t = z.t; os.parent.getWorldQuaternion(t.s); os.quaternion.copy(t.s.invert()).multiply(q); os.updateMatrixWorld(true); }
// oriente un os : axe y = d, et son axe de charnière aligné sur n (pose de repos en T : bras z = ∓n, jambe x = n)
function charniere(z, os, d, n, g) {
  const t = z.t, X = t.u1 || (t.u1 = new z.V()), Z = t.u2 || (t.u2 = new z.V()); t.f ||= new z.Q();
  if (g) { Z.copy(n).multiplyScalar(-g); X.crossVectors(d, Z); } else { X.copy(n); Z.crossVectors(X, d); }
  t.f.setFromRotationMatrix(t.m.makeBasis(X, d, Z)); monde(z, os, t.f);
}
// deux os (longueurs l1 et l2) jusqu'à la cible ; c = côté vers lequel plie l'articulation ; g = 1 bras gauche, -1 bras droit, 0 jambe.
// Rend la direction du second os dans t.e et l'axe de la charnière dans t.n.
function plier(z, o1, o2, l1, l2, cible, c, g) {
  const t = z.t, n = t.n || (t.n = new z.V()); t.p.setFromMatrixPosition(o1.matrixWorld); t.b.copy(cible).sub(t.p); let d = t.b.length() || 1e-5; t.b.divideScalar(d);
  d = Math.min(l1 + l2 - 2e-3, Math.max(Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * 0.79), d));                     // pli maximal : 142°
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); t.c.copy(c).addScaledVector(t.b, -c.dot(t.b)); if (t.c.lengthSq() < 1e-6) t.c.set(0, 0, 1); t.c.normalize();
  // le coude et le genou ne basculent jamais d'un coup : on garde le côté de l'image précédente et on glisse vers le nouveau
  const pl = z.plis || (z.plis = new Map()), av = pl.get(o1); if (av) { av.addScaledVector(t.b, -av.dot(t.b)); if (av.lengthSq() > 0.02) t.c.lerp(av.normalize(), 0.72).normalize(); av.copy(t.c); } else pl.set(o1, t.c.clone());
  n.crossVectors(t.c, t.b).normalize(); t.d.copy(t.b).multiplyScalar(a).addScaledVector(t.c, h); t.e.copy(t.b).multiplyScalar(d).sub(t.d).normalize(); t.d.normalize(); charniere(z, o1, t.d, n, g); charniere(z, o2, t.e, n, g);
}
// épaule : la clavicule accompagne le bras quand il se lève
function epaule(z, s, cible) {
  const { b, t } = z, S = b["Shoulder" + s], C = b.Chest || b.Torso; if (!S) return; t.p.setFromMatrixPosition(b["UpperArm" + s].matrixWorld); t.a.copy(cible).sub(t.p).normalize(); t.b.setFromMatrixColumn(C.matrixWorld, 1).normalize();
  const el = Math.acos(Math.max(-1, Math.min(1, -t.a.dot(t.b)))), k = Math.min(0.5, Math.max(0, el - 1.15) * 0.42); if (k < 0.01) return;
  t.c.setFromMatrixColumn(C.matrixWorld, 2).normalize(); t.q.setFromAxisAngle(t.c, s === "L" ? k : -k); S.getWorldQuaternion(t.r); t.r.premultiply(t.q); monde(z, S, t.r);
}
const V3 = (v) => [v.x, v.y, v.z], versT = (p) => [-p[2], p[1], p[0]];
function main(z, P, s) {
  const t = z.t, g = s === "L" ? 1 : -1, T = tenue(P, s === "R"), etats = z.poignets || (z.poignets = {}), k = P.nom + s; if (z.nomP !== P.nom) { z.nomP = P.nom; z.poignets = {}; }
  const u = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, et = z.poignets[k] || (z.poignets[k] = {});
  const w = poignet(V3(t.e), V3(t.n), T.idx && u(versT(T.idx)), T.doigts && u(versT(T.doigts)), T.deux, et), X = t.u1, Z = t.u2, Y = t.u3 || (t.u3 = new z.V());
  X.set(...w.mi).multiplyScalar(g); Z.crossVectors(X, t.e); t.f.setFromRotationMatrix(t.m.makeBasis(X, t.e, Z)); monde(z, z.b["LowerArm" + s], t.f);
  Y.set(...w.f); X.set(...w.i).multiplyScalar(g); Z.crossVectors(X, Y); t.f.setFromRotationMatrix(t.m.makeBasis(X, Y, Z)); monde(z, z.b["Wrist" + s], t.f);
}
function outil(r, z, n, base, C) {
  let o = z.outils[n]; if (o) return o; const g = new C.geo(), pos = [], nor = [], col = [], ix = [];
  for (const [m, h] of OUTILS[n]()) { const d = pos.length / 3, c = [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2)); for (const v of m.pos) pos.push(v); for (const v of m.nor) nor.push(v); for (let i = 0; i < m.pos.length; i += 3) col.push(...c); for (const i of m.idx) ix.push(i + d); }
  for (const [k, v] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(k, new C.att(new Float32Array(v), 3)); g.setIndex(ix);
  if (!C.mat) { C.mat = new z.K.P.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05 }); C.mat.vertexColors = true; }
  o = new C.mesh(g, C.mat); o.matrixAutoUpdate = false; o.castShadow = true; o.frustumCulled = false; r.holder.add(o); return (z.outils[n] = o);
}
// remet les os comme le mélangeur les a laissés (il ne réécrit pas une valeur qui n'a pas changé) ; à appeler avant lui
export function restaurer(z) { if (!z?.sale) return; z.sale = false; z.os.forEach((o, i) => { o.quaternion.copy(z.q0[i]); o.position.copy(z.p0[i]); }); for (const [o, , , q] of z.doigts) o.quaternion.copy(q); }
export function ranger(z) { if (z) for (const n in z.outils) z.outils[n].visible = false; }

// à appeler juste après le mélangeur ; geste = { P, k } ; dy = abaissement déjà fait par le jeu (assis…), à annuler
export function appliquer(r, z, geste, C) {
  const { b, t, V, Q } = z, P = geste.P, w = geste.k, H = r.holder, vu = new Set();
  // on calcule dans le repère du personnage : le support est ramené à l'origine, il est replacé juste après
  H.matrix.identity(); H.matrixWorld.identity(); r.root.updateMatrix(); r.root.matrixWorld.copy(r.root.matrix); for (const e of r.root.children) e.updateMatrixWorld(true);
  if (!z.pied) mesurer(r, z);
  z.os.forEach((o, i) => { z.q0[i].copy(o.quaternion); z.p0[i].copy(o.position); });
  z.sale = true;
  // buste plus court ou plus long que le corps de référence : les mains suivent la hauteur des épaules
  const haut = (p) => Math.max(-0.14, Math.min(0.1, z.dy)) * Math.max(0, Math.min(1, (p[1] - P.h + 0.2) / 0.5)) * Math.cos(Math.min(1.4, Math.abs(P.pe)));
  const k = z.k, e = r.root.scale.y, marche = P.marche, X = t.x || (t.x = new V()), T1 = t.g || (t.g = new V()), T2 = t.h || (t.h = new V());
  const E = (o, x, y, zz) => { if (o) o.quaternion.setFromAxisAngle(X.set(0, 1, 0), y).multiply(t.q.setFromAxisAngle(X.set(1, 0, 0), x)).multiply(t.r.setFromAxisAngle(X.set(0, 0, 1), zz)); };
  if (!marche) {
    // bassin : la hanche à la hauteur voulue, un tiers de l'inclinaison
    const bp = P.bp, pb = bp ? bp[0] : P.pe * (P.assis ? 0.1 : 0.42), rb = bp ? bp[1] : 0, tb = bp ? bp[2] : P.to * 0.3, dt = P.to - tb, dr = P.ro - rb; E(b.Body, pb, tb, rb); b.Body.updateMatrixWorld(true);
    T1.setFromMatrixPosition(b.UpperLegL.matrixWorld).add(T2.setFromMatrixPosition(b.UpperLegR.matrixWorld)).multiplyScalar(0.5); vers(T2, [P.hx, P.h, P.hz], k).sub(T1); b.Body.position.addScaledVector(T2, 1 / e);
    if (b.Hips) E(b.Hips, 0, 0, 0);
    E(b.Abdomen, (P.pe - pb) * 0.5, dt * 0.45, dr * 0.5); E(b.Torso, (P.pe - pb) * 0.5, dt * 0.55, dr * 0.5); if (b.Chest) E(b.Chest, 0, 0, 0);
  } else { E(b.Abdomen, P.pe * 0.5, P.to * 0.4, P.ro); E(b.Torso, P.pe * 0.5, P.to * 0.6, 0); }
  E(b.Neck, P.th * 0.45, P.ty * 0.4, 0); E(b.Head, P.th * 0.55, P.ty * 0.6, 0);
  b.Body.updateMatrixWorld(true);
  // jambes
  if (!marche) for (const s of ["L", "R"]) {
    const f = P[s === "L" ? "fG" : "fD"], m = z.pied[s], c = s === "L" ? 1 : -1; vers(T1, [f[0], f[1], f[2]], k); T1.y += m.y - 0.06 * k;
    const kn = P[s === "L" ? "kG" : "kD"]; vers(T2, kn || [1, 0.05, (s === "L" ? -1 : 1) * 0.2]);
    plier(z, b["UpperLeg" + s], b["LowerLeg" + s], z.cuisse, m.l, T1, T2, 0);
    // pied posé sous la cheville réellement atteinte
    const g = b["LowerLeg" + s], F = b["Foot" + s]; t.p.setFromMatrixPosition(g.matrixWorld).addScaledVector(t.e, m.l);
    t.q.setFromAxisAngle(X.set(0, 1, 0), c * f[4]).multiply(t.r.setFromAxisAngle(X.set(1, 0, 0), -f[3])); T2.copy(m.d).applyQuaternion(t.q).add(t.p); const q = t.f || (t.f = new Q()); q.copy(t.q).multiply(m.q);
    F.position.copy(F.parent.worldToLocal(T2)); monde(z, F, q);
  }
  // bras
  for (const s of ["R", "L"]) {
    const u = b["UpperArm" + s], a = b["LowerArm" + s], p = P[s === "R" ? "D" : "G"], c = s === "R" ? 1 : -1; if (!p) continue;
    vers(T1, p, k); T1.y += haut(p);
    if (s === "R" && (P.bouche > 0 || P.tempe > 0)) {   // la bouche ou la tempe de ce personnage
      const h = b.Head.matrixWorld, m = t.a.setFromMatrixPosition(h), x = t.b.setFromMatrixColumn(h, 0).normalize(); if (P.tempe) m.addScaledVector(x, -0.13 * k);
      m.addScaledVector(t.c.setFromMatrixColumn(h, 1).normalize(), (P.tempe ? 0.1 : -0.03) * k).addScaledVector(t.d.setFromMatrixColumn(h, 2).normalize(), (P.tempe ? 0.1 : 0.14) * k); T1.lerp(m, P.bouche || P.tempe);
    }
    const l1 = a.position.length() * e, l2 = b["Wrist" + s].position.length() * e + ALLONGE, kd = P.kd;
    const co = P[s === "R" ? "cD" : "cG"]; epaule(z, s, T1); vers(T2, co || (kd ? [kd[0], kd[1], kd[2] * c] : [-0.45, -1, c * 0.75])); plier(z, u, a, l1, l2, T1, T2, s === "L" ? 1 : -1); main(z, P, s);
  }
  // fondu avec l'animation de base
  if (w < 0.999) z.os.forEach((o, i) => { o.quaternion.slerpQuaternions(z.q0[i], t.q.copy(o.quaternion), w); if (o === b.Body || o === b.FootL || o === b.FootR) o.position.lerpVectors(z.p0[i], T1.copy(o.position), w); });
  const serre = P.outil === "caisse" || P.outil === "buche" ? 0.3 : P.outil && !P.prise?.libre ? 1 : APLAT[P.nom] ? 0.12 : 0.3;
  for (const [o, a, s, q] of z.doigts) o.quaternion.copy(q).multiply(t.q.setFromAxisAngle(X.set(1, 0, 0), a * (APLAT[P.nom]?.includes(s) ? 0.12 : serre) * w));
  // outils, dans la main
  for (const [n, pr] of [[P.outil, P.prise], [P.outil2, P.prise2], [P.trousse && "trousse", P.trousse && { p: P.trousse, d: [0, -1, 0], libre: true }]]) {
    if (!n || !pr || w < 0.35) continue; const o = outil(r, z, n, null, C); vu.add(n); o.visible = true;
    // l'outil suit la main réellement placée (le bras peut être trop court pour la cible)
    const main = pr.libre || pr.p !== P.D && pr.p !== P.G ? null : pr.p === P.G ? "L" : "R"; let p = [pr.p[0] * k, pr.p[1] * k + (n === "trousse" ? 0 : haut(pr.p)), pr.p[2] * k];
    if (main) { r.root.updateMatrixWorld(true); const g = b["LowerArm" + main]; t.p.setFromMatrixPosition(g.matrixWorld); t.a.setFromMatrixColumn(g.matrixWorld, 1).normalize(); t.p.addScaledVector(t.a, b["Wrist" + main].position.length() * e + ALLONGE); p = [t.p.z, t.p.y, -t.p.x]; }
    matOutil(p, pr.d, z.mo); const m = o.matrix.elements, q = z.mo; for (let i = 0; i < 4; i++) { m[i * 4] = -q[i * 4 + 2]; m[i * 4 + 1] = q[i * 4 + 1]; m[i * 4 + 2] = q[i * 4]; m[i * 4 + 3] = q[i * 4 + 3]; }
  }
  for (const n in z.outils) if (!vu.has(n)) z.outils[n].visible = false;
}
