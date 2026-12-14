// Bibliothèque de formes pour les modèles 3D des mods Dropnauts (Mickael).
// Chaque fonction renvoie un maillage simple { pos, nor, uv, idx } (tableaux de nombres),
// indépendant de three.js. poser(n, tuile, maillage, opts) l'ajoute à un modèle du jeu
// (n = constructeur passé à build(n) d'une recette) comme les formes de base (box, cyl…).
// Repère : x = avant, y = haut, z = côté (comme les recettes du jeu).

// ---------------------------------------------------------------- outils
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Maillage vide et ajout de triangles « plats » (normales par face : arêtes nettes)
export function maillage() { return { pos: [], nor: [], uv: [], idx: [] }; }
function triPlat(m, a, b, c) {
  const n = norm(cross(sub(b, a), sub(c, a))), i = m.pos.length / 3;
  for (const p of [a, b, c]) { m.pos.push(p[0], p[1], p[2]); m.nor.push(n[0], n[1], n[2]); }
  // projection UV sur le plan dominant de la face
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  for (const p of [a, b, c]) {
    if (ax >= ay && ax >= az) m.uv.push(p[2], p[1]); else if (ay >= az) m.uv.push(p[0], p[2]); else m.uv.push(p[0], p[1]);
  }
  m.idx.push(i, i + 1, i + 2);
}
function quadPlat(m, a, b, c, d) { triPlat(m, a, b, c); triPlat(m, a, c, d); }

// Fusionne plusieurs maillages
export function fusion(...ms) {
  const r = maillage();
  for (const m of ms) {
    const o = r.pos.length / 3;
    for (const v of m.pos) r.pos.push(v); for (const v of m.nor) r.nor.push(v); for (const v of m.uv) r.uv.push(v);
    for (const i of m.idx) r.idx.push(i + o);
  }
  return r;
}
// Déplace / tourne (ordre X puis Y puis Z) / met à l'échelle un maillage
export function transformer(m, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const r = { pos: [], nor: [], uv: m.uv.slice(), idx: m.idx.slice() };
  const rot = (p) => {
    let [a, b, c] = p;
    [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)];
    [a, c] = [a * Math.cos(ry) + c * Math.sin(ry), -a * Math.sin(ry) + c * Math.cos(ry)];
    [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)];
    return [a, b, c];
  };
  for (let i = 0; i < m.pos.length; i += 3) {
    const p = rot([m.pos[i] * sx, m.pos[i + 1] * sy, m.pos[i + 2] * sz]);
    r.pos.push(p[0] + x, p[1] + y, p[2] + z);
    const n = norm(rot([m.nor[i] / sx, m.nor[i + 1] / sy, m.nor[i + 2] / sz]));
    r.nor.push(...n);
  }
  return r;
}

// Triangulation d'un polygone 2D simple (concave possible) par « oreilles »
function trianguler(pts) {
  const n = pts.length; if (n < 3) return [];
  let aire = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; aire += a[0] * b[1] - b[0] * a[1]; }
  const ordre = [...Array(n).keys()]; if (aire < 0) ordre.reverse();
  const dans = (p, a, b, c) => {
    const s = (u, v, w) => (u[0] - w[0]) * (v[1] - w[1]) - (v[0] - w[0]) * (u[1] - w[1]);
    const d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  const tris = []; let garde = 0;
  while (ordre.length > 3 && garde++ < 5000) {
    let coupe = false;
    for (let i = 0; i < ordre.length; i++) {
      const ia = ordre[(i + ordre.length - 1) % ordre.length], ib = ordre[i], ic = ordre[(i + 1) % ordre.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-12) continue;   // angle rentrant
      if (ordre.some((j) => j !== ia && j !== ib && j !== ic && dans(pts[j], a, b, c))) continue;
      tris.push([ia, ib, ic]); ordre.splice(i, 1); coupe = true; break;
    }
    if (!coupe) break;
  }
  if (ordre.length === 3) tris.push([ordre[0], ordre[1], ordre[2]]);
  return tris;
}
// Rééchantillonne un contour fermé en n points régulièrement espacés
function reechantillonner(pts, n) {
  const L = [0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const tot = L[L.length - 1], out = [];
  for (let k = 0; k < n; k++) {
    const t = k / n * tot; let i = 0; while (i < pts.length - 1 && L[i + 1] < t) i++;
    const a = pts[i], b = pts[(i + 1) % pts.length], f = (t - L[i]) / ((L[i + 1] - L[i]) || 1);
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}
// Échantillonne un contour fermé « étoilé » par n rayons partant de son centre (angles réguliers, départ en bas)
function parRayons(pts, n) {
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= pts.length; cy /= pts.length;
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + k / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    let best = null;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], ex = q[0] - p[0], ey = q[1] - p[1];
      const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
      const t = ((p[0] - cx) * ey - (p[1] - cy) * ex) / den, u = ((p[0] - cx) * dy - (p[1] - cy) * dx) / den;
      if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && (best === null || t < best)) best = t;
    }
    out.push(best === null ? [cx, cy] : [cx + dx * best, cy + dy * best]);
  }
  return out;
}
const sens = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
const antiHoraire = (pts) => (sens(pts) < 0 ? pts.slice().reverse() : pts);

// ---------------------------------------------------------------- 1. bloc libre, biseau et plaque chanfreinée
// Bloc à 8 coins quelconques (bas : 4 coins, haut : 4 coins, dans l'ordre avant-gauche, avant-droit, arrière-droit, arrière-gauche).
export function bloc(bas, haut) {
  const m = maillage(), [a, b, c, d] = bas, [e, f, g, h] = haut;
  quadPlat(m, a, b, c, d); quadPlat(m, e, h, g, f);                 // dessous, dessus
  quadPlat(m, a, e, f, b); quadPlat(m, b, f, g, c); quadPlat(m, c, g, h, d); quadPlat(m, d, h, e, a);
  return m;
}
// Biseau : boîte dont le dessus est incliné (pente vers l'avant ou l'arrière) — blindage incliné, glacis
// w = longueur (x), d = largeur (z), hAvant / hArriere = hauteurs aux deux bouts, retrait = rentrée du dessus à l'avant
export function biseau(w, d, hAvant, hArriere, { retraitAvant = 0, retraitArriere = 0, retraitCotes = 0 } = {}) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  return bloc(
    [[x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, 0, z0]],
    [[x1 - retraitAvant, hAvant, z0 + retraitCotes], [x1 - retraitAvant, hAvant, z1 - retraitCotes], [x0 + retraitArriere, hArriere, z1 - retraitCotes], [x0 + retraitArriere, hArriere, z0 + retraitCotes]],
  );
}
// Boîte simple (12 triangles), base à y = 0 comme les boîtes du jeu
export const boite = (w, h, d) => biseau(w, d, h, h);
// Plaque chanfreinée : boîte aux arêtes coupées en biais (c = taille du chanfrein)
export function plaqueChanfreinee(w, h, d, c = 0.05) {
  c = Math.min(c, w / 2.1, h / 2.1, d / 2.1);
  const prof = (k) => [[-w / 2 + k, -h / 2], [w / 2 - k, -h / 2], [w / 2, -h / 2 + k], [w / 2, h / 2 - k], [w / 2 - k, h / 2], [-w / 2 + k, h / 2], [-w / 2, h / 2 - k], [-w / 2, -h / 2 + k]]
    .map(([x, y]) => [x, y]);
  // profil (x,y) chanfreiné, tiré le long de z avec un chanfrein aux deux faces
  const sections = [
    { z: -d / 2, p: prof(c).map(([x, y]) => [x * (1 - 2 * c / w), y * (1 - 2 * c / h)]) },
    { z: -d / 2 + c, p: prof(c) }, { z: d / 2 - c, p: prof(c) },
    { z: d / 2, p: prof(c).map(([x, y]) => [x * (1 - 2 * c / w), y * (1 - 2 * c / h)]) },
  ];
  return transformer(loftZ(sections), { y: h / 2 });
}

// ---------------------------------------------------------------- 2. extrusion de profil
// Profil 2D fermé (x, y) extrudé sur l'épaisseur e le long de z (centré). chanfrein : biseaute les bords avant/arrière.
export function extrusion(profil, e, { chanfrein = 0 } = {}) {
  const p = antiHoraire(profil);
  if (chanfrein > 0) {
    const c = Math.min(chanfrein, e / 2.2), cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
    const rentre = p.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x - dx / l * c, y - dy / l * c]; });
    return loftZ([{ z: -e / 2, p: rentre }, { z: -e / 2 + c, p }, { z: e / 2 - c, p }, { z: e / 2, p: rentre }]);
  }
  return loftZ([{ z: -e / 2, p }, { z: e / 2, p }]);
}
// Loft le long de z : sections {z, p:[[x,y]...]} ayant le même nombre de points, extrémités bouchées
function loftZ(sections) {
  const m = maillage(), n = sections[0].p.length;
  const P = (s, i) => [s.p[i][0], s.p[i][1], s.z];
  for (let k = 0; k < sections.length - 1; k++) {
    const A = sections[k], B = sections[k + 1];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; quadPlat(m, P(A, i), P(A, j), P(B, j), P(B, i)); }
  }
  const tris = trianguler(sections[0].p);
  const S0 = sections[0], S1 = sections[sections.length - 1];
  for (const [a, b, c] of tris) { triPlat(m, P(S0, a), P(S0, c), P(S0, b)); triPlat(m, P(S1, a), P(S1, b), P(S1, c)); }
  return m;
}

// ---------------------------------------------------------------- 3. transition entre profils
// Passe d'un profil à l'autre le long de l'axe x (vers l'avant). sections : [{x, profil:[[z,y]...]}, ...]
// Les profils sont rééchantillonnés au même nombre de points. lisse=true : normales lissées (carlingue, nez arrondi).
export function transition(sections, { points = 24, lisse = false } = {}) {
  // chaque profil est échantillonné par des rayons partant de son centre, aux mêmes angles :
  // le point k d'un profil correspond toujours au point k du suivant (pas de torsion)
  const S = sections.map((s) => ({ z: s.x, p: parRayons(antiHoraire(s.profil), points) }));
  let m = loftZ(S);
  // repère loft : (x=z profil, y, z=avance) -> (x=avance, y, z=z profil)
  m = { pos: [], nor: [], uv: m.uv, idx: m.idx, _src: m };
  const src = m._src; delete m._src;
  for (let i = 0; i < src.pos.length; i += 3) { m.pos.push(src.pos[i + 2], src.pos[i + 1], src.pos[i]); m.nor.push(src.nor[i + 2], src.nor[i + 1], src.nor[i]); }
  for (let i = 0; i < m.idx.length; i += 3) { const t = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = t; }   // miroir : retourne les faces
  return lisse ? lisserNormales(m, true) : m;
}
// Profils prêts à l'emploi pour transition()
export const profils = {
  rectangle: (l, h, y0 = 0) => [[-l / 2, y0], [l / 2, y0], [l / 2, y0 + h], [-l / 2, y0 + h]],
  trapeze: (lBas, lHaut, h, y0 = 0) => [[-lBas / 2, y0], [lBas / 2, y0], [lHaut / 2, y0 + h], [-lHaut / 2, y0 + h]],
  ellipse: (l, h, n = 20, y0 = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * l / 2, y0 + h / 2 + Math.sin(a) * h / 2]; }),
  octogone: (l, h, c = 0.25, y0 = 0) => { const cx = l * c, cy = h * c; return [[-l / 2 + cx, y0], [l / 2 - cx, y0], [l / 2, y0 + cy], [l / 2, y0 + h - cy], [l / 2 - cx, y0 + h], [-l / 2 + cx, y0 + h], [-l / 2, y0 + h - cy], [-l / 2, y0 + cy]]; },
};

// ---------------------------------------------------------------- 4. prismes à n faces
// Prisme vertical (axe y) à n faces : réservoirs, tours, fûts. rHaut pour un prisme effilé, chanfrein pour casser les arêtes haut/bas.
export function prisme(r, h, cotes = 6, { rHaut = r, chanfrein = 0, decalage = Math.PI / cotes } = {}) {
  const poly = (rr) => Array.from({ length: cotes }, (_, i) => { const a = decalage + i / cotes * Math.PI * 2; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
  const c = Math.min(chanfrein, h / 2.2, r / 2);
  const secs = c > 0
    ? [{ z: 0, p: poly(r - c) }, { z: c, p: poly(r) }, { z: h - c, p: poly(rHaut) }, { z: h, p: poly(rHaut - c) }]
    : [{ z: 0, p: poly(r) }, { z: h, p: poly(rHaut) }];
  // loft le long de z puis on couche l'axe z sur y
  return transformer(loftZ(secs), { rx: -Math.PI / 2 });
}
// Fût de canon à facettes le long de x (vers l'avant), avec manchon et frein de bouche optionnels
export function fut(longueur, r, { cotes = 8, rBout = r * 0.9, manchon = null, frein = null } = {}) {
  let m = transformer(prisme(r, longueur, cotes, { rHaut: rBout }), { rz: -Math.PI / 2 });
  if (manchon) m = fusion(m, transformer(prisme(manchon.r, manchon.l, cotes), { rz: -Math.PI / 2, x: manchon.x || 0 }));
  if (frein) m = fusion(m, transformer(prisme(frein.r, frein.l, cotes, { chanfrein: frein.r * 0.25 }), { rz: -Math.PI / 2, x: longueur - frein.l * 0.6 }));
  return m;
}

// ---------------------------------------------------------------- 5. capsules et membres effilés
// Membre effilé le long de -y depuis l'origine (épaule/hanche) : r1 en haut, r2 en bas, extrémités arrondies, normales lisses.
export function membre(r1, r2, longueur, { seg = 12, anneaux = 6, aplati = 1 } = {}) {
  const m = maillage(), lignes = [];
  // profil : demi-sphère haute, cône, demi-sphère basse
  const prof = [];
  for (let i = 0; i <= anneaux; i++) { const a = Math.PI / 2 - i / anneaux * Math.PI / 2; prof.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
  for (let i = 0; i <= anneaux; i++) { const a = -i / anneaux * Math.PI / 2; prof.push([Math.cos(a) * r2, -longueur + Math.sin(a) * r2]); }
  for (const [rr, yy] of prof) {
    const l = [];
    for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2; l.push(m.pos.length / 3); m.pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr * aplati); m.uv.push(s / seg, yy); m.nor.push(0, 0, 0); }
    lignes.push(l);
  }
  for (let k = 0; k < lignes.length - 1; k++) for (let s = 0; s < seg; s++) {
    const a = lignes[k][s], b = lignes[k][s + 1], c = lignes[k + 1][s + 1], d = lignes[k + 1][s];
    m.idx.push(a, b, c, a, c, d);
  }
  return lisserNormales(m, true);
}
export const capsule = (r, longueur, o) => membre(r, r, longueur, o);

// ---------------------------------------------------------------- 6. grilles, maillons, rivets en série
// Grille de barreaux (grille anti-roquettes) dans le plan x/y, épaisseur selon z
export function grille(l, h, { barresV = 10, barresH = 2, ep = 0.03, cadre = 0.05 } = {}) {
  const parts = [];
  const barre = (w, hh, x, y) => transformer(boite(w, hh, ep), { x, y: y - hh / 2 });
  parts.push(barre(l, cadre, 0, h - cadre / 2), barre(l, cadre, 0, cadre / 2), barre(cadre, h, -l / 2 + cadre / 2, h / 2), barre(cadre, h, l / 2 - cadre / 2, h / 2));
  for (let i = 1; i < barresV + 1; i++) parts.push(barre(ep, h - 2 * cadre, -l / 2 + i * l / (barresV + 1), h / 2));
  for (let j = 1; j < barresH + 1; j++) parts.push(barre(l - 2 * cadre, ep * 1.3, 0, j * h / (barresH + 1)));
  return fusion(...parts);
}
// Rivets (petites demi-sphères à facettes) répartis entre deux points, tête tournée vers +normale (axe par défaut : +z)
export function rivets(a, b, n, { r = 0.02, axe = "z" } = {}) {
  const parts = [], rot = axe === "z" ? { rx: Math.PI / 2 } : axe === "-z" ? { rx: -Math.PI / 2 } : axe === "x" ? { rz: -Math.PI / 2 } : axe === "-x" ? { rz: Math.PI / 2 } : {};
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    parts.push(transformer(prisme(r, r * 0.6, 6, { rHaut: r * 0.45 }), { ...rot, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t }));
  }
  return fusion(...parts);
}
// Chenille à maillons : maillons répartis sur le contour d'un « stade » (deux roues de rayon `rayon`
// centrées en (x0,0) et (x1,0)) dans le plan x/y ; largeur selon z. Les crampons sont tournés vers l'extérieur.
export function chenille(x0, x1, rayon, largeur, { maillons = 0, ep = 0.05, crampon = 0.025 } = {}) {
  const d = x1 - x0, L = 2 * d + 2 * Math.PI * rayon, n = maillons || Math.round(L / 0.16);
  const point = (s) => {   // [x, y, angle φ] : φ tourne la direction « extérieure » (0,-1) vers la normale du contour
    if (s < d) return [x0 + s, -rayon, 0];
    s -= d; if (s < Math.PI * rayon) { const t = -Math.PI / 2 + s / rayon; return [x1 + Math.cos(t) * rayon, Math.sin(t) * rayon, t + Math.PI / 2]; }
    s -= Math.PI * rayon; if (s < d) return [x1 - s, rayon, Math.PI];
    s -= d; const t = Math.PI / 2 + s / rayon; return [x0 + Math.cos(t) * rayon, Math.sin(t) * rayon, t + Math.PI / 2];
  };
  const lm = L / n * 0.86;
  const maillon = fusion(
    transformer(boite(lm, ep, largeur), { y: -ep }),
    transformer(boite(lm * 0.35, crampon, largeur * 0.92), { y: -ep - crampon }),
    transformer(boite(lm * 0.5, ep * 0.6, largeur * 0.12), { y: 0, z: 0 }),          // guide central
  );
  const parts = [];
  for (let i = 0; i < n; i++) { const [x, y, a] = point((i + 0.5) / n * L); parts.push(transformer(maillon, { rz: a, x, y })); }
  return fusion(...parts);
}

// ---------------------------------------------------------------- 7. lissage
// Soude les sommets confondus, subdivise (chaque triangle en 4) puis lisse (Taubin, sans rétrécir) ; normales lissées.
export function lisser(m0, { iterations = 1, force = 0.5 } = {}) {
  let { P, T } = souder(m0);
  for (let it = 0; it < iterations; it++) {
    const milieu = new Map(), T2 = [];
    const mil = (a, b) => { const k = a < b ? a + "," + b : b + "," + a; let i = milieu.get(k); if (i === undefined) { i = P.length; P.push([(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2, (P[a][2] + P[b][2]) / 2]); milieu.set(k, i); } return i; };
    for (const [a, b, c] of T) { const ab = mil(a, b), bc = mil(b, c), ca = mil(c, a); T2.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); }
    T = T2;
    P = taubin(P, T, force, 2);
  }
  const m = maillage();
  for (const p of P) { m.pos.push(...p); m.nor.push(0, 0, 0); m.uv.push(p[0], p[1]); }
  for (const t of T) m.idx.push(...t);
  return lisserNormales(m, true);
}
function souder(m) {
  const cle = new Map(), P = [], remap = [];
  for (let i = 0; i < m.pos.length; i += 3) {
    const k = Math.round(m.pos[i] * 1e4) + "," + Math.round(m.pos[i + 1] * 1e4) + "," + Math.round(m.pos[i + 2] * 1e4);
    let j = cle.get(k); if (j === undefined) { j = P.length; P.push([m.pos[i], m.pos[i + 1], m.pos[i + 2]]); cle.set(k, j); }
    remap.push(j);
  }
  const T = [];
  for (let i = 0; i < m.idx.length; i += 3) { const a = remap[m.idx[i]], b = remap[m.idx[i + 1]], c = remap[m.idx[i + 2]]; if (a !== b && b !== c && a !== c) T.push([a, b, c]); }
  return { P, T };
}
function taubin(P, T, lambda, passes) {
  const vois = P.map(() => new Set());
  for (const [a, b, c] of T) { vois[a].add(b).add(c); vois[b].add(a).add(c); vois[c].add(a).add(b); }
  const pas = (Q, k) => Q.map((p, i) => {
    const v = [...vois[i]]; if (!v.length) return p;
    const moy = [0, 0, 0]; for (const j of v) { moy[0] += Q[j][0]; moy[1] += Q[j][1]; moy[2] += Q[j][2]; }
    return [p[0] + k * (moy[0] / v.length - p[0]), p[1] + k * (moy[1] / v.length - p[1]), p[2] + k * (moy[2] / v.length - p[2])];
  });
  let Q = P; for (let i = 0; i < passes; i++) { Q = pas(Q, lambda); Q = pas(Q, -lambda - 0.03); }
  return Q;
}
// Normales lissées (moyenne des faces). souder=true : relie aussi les sommets confondus (coutures).
export function lisserNormales(m, souderCoutures = false) {
  const N = new Array(m.pos.length).fill(0), groupe = [];
  const cle = new Map();
  for (let i = 0; i < m.pos.length / 3; i++) {
    if (!souderCoutures) { groupe.push(i); continue; }
    const k = Math.round(m.pos[i * 3] * 1e4) + "," + Math.round(m.pos[i * 3 + 1] * 1e4) + "," + Math.round(m.pos[i * 3 + 2] * 1e4);
    let g = cle.get(k); if (g === undefined) { g = i; cle.set(k, i); } groupe.push(g);
  }
  for (let i = 0; i < m.idx.length; i += 3) {
    const [a, b, c] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]];
    const pa = m.pos.slice(a * 3, a * 3 + 3), pb = m.pos.slice(b * 3, b * 3 + 3), pc = m.pos.slice(c * 3, c * 3 + 3);
    const n = cross(sub(pb, pa), sub(pc, pa));
    for (const v of [a, b, c]) { const g = groupe[v]; N[g * 3] += n[0]; N[g * 3 + 1] += n[1]; N[g * 3 + 2] += n[2]; }
  }
  const r = { ...m, nor: [] };
  for (let i = 0; i < m.pos.length / 3; i++) { const g = groupe[i]; r.nor.push(...norm([N[g * 3], N[g * 3 + 1], N[g * 3 + 2]])); }
  return r;
}


// ---------------------------------------------------------------- 8. tube creux et anneaux (armes)
// Tube creux le long de +x (de 0 à l) : paroi extérieure, âme intérieure et bords (bouche visible).
export function tube(rExt, rInt, l, cotes = 12) {
  const m = maillage(), P = (r, x, k) => { const a = k / cotes * Math.PI * 2; return [x, Math.cos(a) * r, Math.sin(a) * r]; };
  for (let k = 0; k < cotes; k++) {
    const k2 = k + 1;
    quadPlat(m, P(rExt, 0, k), P(rExt, 0, k2), P(rExt, l, k2), P(rExt, l, k));        // extérieur
    quadPlat(m, P(rInt, 0, k), P(rInt, l, k), P(rInt, l, k2), P(rInt, 0, k2));        // âme
    quadPlat(m, P(rInt, l, k), P(rExt, l, k), P(rExt, l, k2), P(rInt, l, k2));        // bord de bouche
    quadPlat(m, P(rInt, 0, k), P(rInt, 0, k2), P(rExt, 0, k2), P(rExt, 0, k));        // bord arrière
  }
  return m;
}
// Barre (prisme) entre deux points a et b : jambes, étais, supports, antennes inclinées
export function segment(a, b, r, cotes = 6) {
  const d = sub(b, a), L = Math.hypot(d[0], d[1], d[2]) || 1e-6, u = [d[0] / L, d[1] / L, d[2] / L];
  const t = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], v = norm(cross(u, t)), w = cross(u, v);
  const m = maillage(), ring = (c) => Array.from({ length: cotes }, (_, k) => { const ang = k / cotes * Math.PI * 2, cs = Math.cos(ang) * r, sn = Math.sin(ang) * r; return [c[0] + v[0] * cs + w[0] * sn, c[1] + v[1] * cs + w[1] * sn, c[2] + v[2] * cs + w[2] * sn]; });
  const A = ring(a), Bv = ring(b);
  for (let k = 0; k < cotes; k++) { const j = (k + 1) % cotes; quadPlat(m, A[k], A[j], Bv[j], Bv[k]); }
  for (let k = 1; k < cotes - 1; k++) { triPlat(m, A[0], A[k + 1], A[k]); triPlat(m, Bv[0], Bv[k], Bv[k + 1]); }
  return m;
}
// Révolution d'un profil [[rayon, z], ...] autour de l'axe z (pneus, moyeux, phares) ; lisse=true pour arrondir
export function revolution(profil, segments = 16, { lisse = false, ferme = true } = {}) {
  const m = maillage(), P = (r, z, k) => { const a = k / segments * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  const pr = ferme ? profil.concat([profil[0]]) : profil;
  for (let i = 0; i < pr.length - 1; i++) for (let k = 0; k < segments; k++) {
    const [r0, z0] = pr[i], [r1, z1] = pr[i + 1];
    quadPlat(m, P(r0, z0, k), P(r1, z1, k), P(r1, z1, k + 1), P(r0, z0, k + 1));
  }
  return lisse ? lisserNormales(m, true) : m;
}
// Disque plein vu de face (axe x), pour boucher le fond d'une âme
export function rondelle(r, cotes = 12) {
  const m = maillage(), c = [0, 0, 0];
  for (let k = 0; k < cotes; k++) { const a = k / cotes * Math.PI * 2, b = (k + 1) / cotes * Math.PI * 2; triPlat(m, c, [0, Math.cos(b) * r, Math.sin(b) * r], [0, Math.cos(a) * r, Math.sin(a) * r]); }
  return m;
}
// Série d'anneaux le long de +x (manchon segmenté, colliers, manchon perforé)
export function anneaux(r, ep, n, pas, { x0 = 0, cotes = 12 } = {}) {
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(transformer(prisme(r, ep, cotes, { chanfrein: ep * 0.25 }), { rz: -Math.PI / 2, x: x0 + i * pas }));
  return fusion(...parts);
}

// ---------------------------------------------------------------- intégration au jeu
// Ajoute un maillage au modèle en cours (n = constructeur de build(n)), sur la tuile (texture) donnée.
// opts : x, y, z, rx, ry, rz, sx, sy, sz (comme les formes de base). Les classes three.js sont prises
// sur une boîte du jeu (n.lvBox), le mod n'a donc rien à importer.
// UV « comme une boîte » : chaque triangle est projeté sur le plan de son axe dominant, normalisé sur l'encombrement de la pièce
// (chaque grande face reçoit la texture entière, comme les faces des boîtes du jeu). Renvoie un maillage non indexé.
export function uvBoite(m) {
  const P = m.pos, N = m.nor, I = m.idx, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
  const rg = mx.map((v, k) => (v - mn[k]) || 1), o = maillage();
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const n = [Math.abs(uy * vz - uz * vy), Math.abs(uz * vx - ux * vz), Math.abs(ux * vy - uy * vx)];
    const ax = n[0] >= n[1] && n[0] >= n[2] ? 0 : n[1] >= n[2] ? 1 : 2, [p, q] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1];
    for (const v of [a, b, c]) {
      o.pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); o.nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
      o.uv.push((P[v * 3 + p] - mn[p]) / rg[p], (P[v * 3 + q] - mn[q]) / rg[q]); o.idx.push(o.idx.length);
    }
  }
  return o;
}
export function poser(n, tuile, m0, opts = {}) {
  const m = uvBoite(m0);
  const boite = n.lvBox(1, 1, 1), BG = Object.getPrototypeOf(boite.constructor.prototype).constructor, Att = boite.attributes.position.constructor;
  const g = new BG();
  g.setAttribute("position", new Att(new Float32Array(m.pos), 3));
  g.setAttribute("normal", new Att(new Float32Array(m.nor), 3));
  g.setAttribute("uv", new Att(new Float32Array(m.uv), 2));
  g.setIndex(m.idx);
  return n.add(tuile, g, opts);
}
export const triangles = (m) => m.idx.length / 3;
