// Gestes réalistes : une pose par action (soldats, Dropnauts, civils et colons), calculée image par image.
// Le jeu décide de l'action ; ici on ne change que le dessin.
// Repère du corps : x = avant, y = haut, z = droite, origine au sol, entre les pieds ; mètres, pour un corps dont la hanche est à 0,82 m.
// P : h, hx, hz bassin ; pe penché, ro roulis (vers la droite), to torsion (vers la gauche) ; th tête baissée, ty tête tournée (gauche) ;
//     D, G paumes ; fD, fG pieds [x, hauteur de la cheville, z, pointe levée, ouverture] ; outil, et sa prise { p, d, e } (point, direction, écart des mains).
import { FPS, N, CLIPS, donnees } from "./captures.js?v=1.8.0";
const PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const borne = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const doux = (t) => { t = borne(t); return t * t * (3 - 2 * t); };
const L = (a, b, t) => a + (b - a) * t, L3 = (a, b, t) => [L(a[0], b[0], t), L(a[1], b[1], t), L(a[2], b[2], t)];
const cyc = (t, T) => (((t / T) % 1) + 1) % 1;
const cloche = (k, a, b, f = 0.3) => doux((k - a) / ((b - a) * f)) * (1 - doux((k - b + (b - a) * f) / ((b - a) * f)));   // 0 → 1 → 0 entre a et b
const norme = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dirV = (a) => [cos(a), sin(a), 0];           // direction dans le plan vertical avant : 0 = devant, + = vers le haut
const A = 0.06;                                    // hauteur de la cheville

export const nouvellePose = () => ({ h: 0.81, hx: 0, hz: 0, pe: 0, ro: 0, to: 0, th: 0, ty: 0, D: [0.08, 0.76, 0.29], G: [0.08, 0.76, -0.29], fD: [-0.03, A, 0.11, 0, 0.17], fG: [0.045, A, -0.11, 0, 0.17], outil: null, prise: null, bras: false });
// deux mains sur un manche : p = main du haut (droite), d = direction vers la tête de l'outil, e = écart des mains
function manche(P, outil, p, d, e) { d = norme(d); P.outil = outil; P.prise = { p, d }; P.D = p; P.G = [p[0] + d[0] * e, p[1] + d[1] * e, p[2] + d[2] * e]; }
function vivant(P, t, s, k = 1) { P.h += 0.004 * k * sin(t * 1.5 + s); P.pe += 0.012 * k * sin(t * 1.5 + s + 0.6); P.ty += 0.22 * k * sin(t * 0.33 + s) * doux(sin(t * 0.21 + s * 2) * 2); P.hz += 0.012 * k * sin(t * 0.4 + s); }
function aGenou(P) { P.h = 0.47; P.hx = -0.03; P.fD = [-0.42, 0.09, 0.12, -1.15, 0.05]; P.fG = [0.32, A, -0.15, 0, 0.1]; P.kD = [0.4, -1, 0.05]; }
function deuxGenoux(P, h = 0.36) { P.h = h; P.hx = -0.2; P.fD = [-0.42, 0.08, 0.13, -1.3, 0]; P.fG = [-0.42, 0.08, -0.13, -1.3, 0]; P.kD = P.kG = [1, -0.7, 0]; }
function assis(P, t, s, h = 0.47) { P.h = h; P.hx = -0.02; P.fD = [0.4, A, 0.13, 0, 0.12]; P.fG = [0.46, A, -0.13, 0, 0.12]; P.D = [0.3, h + 0.13, 0.15]; P.G = [0.32, h + 0.13, -0.15]; P.pe = 0.12; vivant(P, t, s, 0.7); P.assis = true; }
function fente(P, k = 1) { P.fD = [-0.2 * k, A + 0.02, 0.13, -0.3 * k, 0.4]; P.fG = [0.22 * k, A, -0.12, 0, 0.1]; P.h = 0.81 - 0.07 * k; }

// ------------------------------------------------------------------------------------------------ travail et vie des colons
const ACTES = {
  // houe : on lève, on frappe, on tire la terre vers soi
  hoe(P, t, s) { const k = cyc(t + s, 1.9), l = k < 0.45 ? doux(k / 0.45) : 1 - doux((k - 0.45) / 0.13), tire = cloche(k, 0.6, 1); fente(P); P.h -= 0.03 * (1 - l);
    P.pe = 0.48 - 0.34 * l; P.th = 0.25; P.hx = 0.02 - 0.04 * tire; manche(P, "houe", L3([0.26 - 0.07 * tire, 0.92, 0.1], [0.16, 1.12, 0.12], l), dirV(L(-0.95, 0.75, l)), 0.42); },
  // hache sur un billot
  chop(P, t, s) { const k = cyc(t + s, 2.3), l = k < 0.52 ? doux((k - 0.1) / 0.42) : 1 - Math.pow(borne((k - 0.52) / 0.1), 2), choc = cloche(k, 0.62, 0.72); P.fD = [-0.02, A, 0.2, 0, 0.35]; P.fG = [0.04, A, -0.2, 0, 0.35];
    P.h = 0.79 - 0.11 * (1 - l) - 0.01 * choc; P.pe = 0.55 - 0.68 * l; P.th = 0.2 - 0.1 * l; manche(P, "hache", L3([0.34, 0.72, 0.03], [0.02, 1.62, 0.05], l), dirV(L(-0.12, 2.35, l)), L(0.12, 0.34, l)); },
  // abattage : coup de hache de côté, avec tout le buste
  fell(P, t, s) { const k = cyc(t + s, 2.1), l = k < 0.55 ? doux((k - 0.08) / 0.47) : 1 - Math.pow(borne((k - 0.55) / 0.1), 1.6); fente(P, 0.8); P.to = L(0.5, -0.75, l); P.pe = 0.2; P.th = 0.1; P.ty = -P.to * 0.7;
    const a = L(0.35, -1.9, l), d = [cos(a) * 0.97, L(-0.12, 0.35, l), -sin(a) * 0.97]; manche(P, "hache", L3([0.3, 0.98, -0.12], [0.02, 1.15, 0.34], l), d, L(0.14, 0.3, l)); },
  // scie : va-et-vient, l'autre main tient la bûche
  saw(P, t, s) { const k = 0.5 + 0.5 * sin(PI2 * t / 0.95 + s), pause = doux(sin(t * 0.5 + s) * 6 + 5); fente(P); P.pe = 0.5 + 0.06 * k; P.th = 0.25; P.to = 0.25 - 0.2 * k * pause; P.hx = -0.04 + 0.05 * k * pause;
    P.D = [L(0.2, 0.46, k * pause), 0.8 - 0.05 * k, 0.12]; P.G = [0.46, 0.76, -0.2]; P.outil = "scie"; P.prise = { p: P.D, d: norme([1, -0.22, 0]) }; },
  // pelle : on plante du pied, on soulève, on jette de côté
  shovel(P, t, s, neige = true) { const k = cyc(t + s, 2.9), plante = cloche(k, 0, 0.42), leve = doux((k - 0.34) / 0.2) * (1 - doux((k - 0.78) / 0.2)), jette = cloche(k, 0.52, 0.86); fente(P); P.h = 0.75 - 0.1 * plante; P.pe = 0.34 + 0.32 * plante - 0.12 * leve; P.th = 0.2; P.to = 0.8 * jette; P.ty = 0.1 * jette;
    const p = L3([0.12, 0.95, 0.16], [0.16, 0.98, 0.16], leve); p[0] += 0.12 * plante; p[1] -= 0.14 * plante; const a = L(-1.05, -0.3, leve) + 0.35 * jette; manche(P, neige ? "pelle" : "fourche", p, [cos(a) * cos(0.8 * jette), sin(a), -cos(a) * sin(0.8 * jette)], 0.46); },
  compost(P, t, s) { ACTES.shovel(P, t * 0.92, s, false); },
  // balai : grands gestes de côté, le poids passe d'une jambe à l'autre
  sweep(P, t, s) { const a = t * 2.3 + s, b = sin(a), v = cos(a); P.fD = [-0.06, A, 0.17, 0, 0.3]; P.fG = [0.1, A, -0.16, 0, 0.3]; P.h = 0.785; P.hz = 0.03 * b; P.pe = 0.2; P.th = 0.35; P.to = -0.3 * b; P.ty = 0.12 * b;
    manche(P, "balai", [0.2, 1.17 + 0.02 * v, 0.1 - 0.05 * b], [0.62, -1.02 + 0.06 * Math.max(0, v), 0.45 * b], 0.42); },
  // à genou : jardiner, arracher, planter
  garden(P, t, s) { aGenou(P); const a = cyc(t + s, 2.6), arr = cloche(a, 0.35, 0.8); P.pe = 0.72 - 0.16 * arr; P.th = 0.3; P.to = 0.1 * sin(t * 0.8 + s); P.D = [0.55 - 0.12 * arr, 0.12 + 0.3 * arr + 0.025 * sin(t * 7), 0.06 + 0.1 * arr]; P.G = [0.52 + 0.03 * sin(t * 2.2 + s), 0.13, -0.14]; P.outil = "transplantoir"; P.prise = { p: P.D, d: norme([0.45, -1, 0]) }; },
  tend(P, t, s) { aGenou(P); const k = sin(t * 1.7 + s); P.pe = 0.6; P.th = 0.3; P.to = 0.12 * k; P.D = [0.5 + 0.06 * k, 0.3 + 0.07 * sin(t * 2.6 + s), 0.1]; P.G = [0.5 - 0.06 * k, 0.3 + 0.07 * cos(t * 2.3 + s), -0.12]; },
  // nourrir : écuelle d'un côté, on jette le grain de l'autre
  feed(P, t, s) { const k = cyc(t + s, 2.4), pr = cloche(k, 0, 0.4), je = doux((k - 0.42) / 0.16) * (1 - doux((k - 0.7) / 0.25)); vivant(P, t, s, 0.6); P.pe = 0.14 + 0.1 * je; P.th = 0.32; P.to = -0.25 + 0.5 * je; P.G = [0.26, 1.0, -0.12]; P.D = L3([0.14, 0.85, 0.28], [0.27, 1.06, -0.08], pr).map((v, i) => v + [0.38, 0.06, 0.14][i] * je); P.outil = "ecuelle"; P.prise = { p: P.G, d: [0, 1, 0] }; },
  // puits : on tire la corde main après main
  draw(P, t, s) { const a = t * 3.1 + s, y = (q) => 1.02 + 0.24 * cos(q), x = (q) => 0.34 + 0.035 * Math.max(0, sin(q)); fente(P, 0.7); P.pe = 0.28 + 0.05 * sin(a * 2); P.th = 0.35; P.to = 0.16 * cos(a); P.D = [x(a), y(a), 0.04]; P.G = [x(a + Math.PI), y(a + Math.PI), -0.04]; },
  // laver : on frotte, puis on se passe l'eau sur le visage
  wash(P, t, s) { const k = cyc(t + s * 3, 9), v = cloche(k, 0.62, 0.86, 0.35), a = t * 7 + s; P.h = 0.79; P.pe = 0.48 - 0.05 * v; P.th = 0.35 + 0.15 * v; const f = [0.45 + 0.03 * sin(a), 0.86 + 0.02 * cos(a), 0.05], g = [0.45 - 0.03 * sin(a), 0.86 - 0.02 * cos(a), -0.05]; P.D = L3(f, [0.42, 1.27 + 0.02 * sin(a * 1.3), 0.05], v); P.G = L3(g, [0.42, 1.27 + 0.02 * sin(a * 1.3), -0.05], v); },
  // poste de travail : les deux mains s'activent, coup d'œil au résultat
  work(P, t, s) { const o = doux(sin(t * 0.55 + s) * 3 - 1); P.h = 0.8; P.pe = 0.22 - 0.1 * o; P.th = 0.34 - 0.2 * o; P.to = 0.08 * sin(t * 0.9 + s); const f = (q, z) => [0.42 + 0.05 * sin(t * 1.9 + q), 1.02 + 0.025 * Math.abs(sin(t * 5.2 + q)), z + 0.06 * sin(t * 1.3 + q)]; P.D = f(s, 0.13); P.G = f(s + 2, -0.13); },
  // réparer : marteau, trois coups puis on vérifie
  fix(P, t, s) { const k = cyc(t + s, 3.2), n = k * 4, c = n < 3 ? n % 1 : 0, l = n < 3 ? (c < 0.6 ? doux(c / 0.6) : 1 - Math.pow((c - 0.6) / 0.4, 0.6)) : 0.25, v = n >= 3 ? cloche(k, 0.75, 1) : 0; fente(P, 0.6); P.pe = 0.16 + 0.1 * v; P.th = 0.15; P.to = -0.18 * l; P.G = [0.44, 1.05, -0.1]; P.D = L3([0.36, 1.1, 0.02], [0.16, 1.42, 0.27], l); P.outil = "marteau"; P.prise = { p: P.D, d: dirV(L(0.25, 1.95, l)) }; },
  // monter un abri : on enfonce un piquet, un genou à terre
  setup(P, t, s) { const c = cyc(t + s, 1.05), l = c < 0.6 ? doux(c / 0.6) : 1 - Math.pow((c - 0.6) / 0.4, 0.6); aGenou(P); P.pe = 0.42 - 0.12 * l; P.th = 0.3; P.G = [0.5, 0.3, -0.08]; P.D = L3([0.42, 0.44, 0.03], [0.24, 0.98, 0.25], l); P.outil = "marteau"; P.prise = { p: P.D, d: dirV(L(0.1, 1.7, l)) }; },
  // bricoler : clé, tour après tour
  tinker(P, t, s) { const k = cyc(t + s, 1.7), r = k < 0.6 ? doux(k / 0.6) : 1 - doux((k - 0.6) / 0.4), a = L(0.9, -0.5, r); fente(P, 0.5); P.pe = 0.32; P.th = 0.3; P.to = 0.1 - 0.2 * r; P.G = [0.42, 0.92, -0.12]; const d = [0.35, -sin(a), -cos(a)]; P.D = [0.46 - 0.06, 0.95 + 0.2 * sin(a), 0.02 + 0.2 * cos(a)]; P.outil = "cle"; P.prise = { p: P.D, d: norme(d) }; },
  // soulever puis poser une caisse, avec les jambes
  haul(P, t, s) { const k = cyc(t + s, 3.6), b = 1 - doux((k - 0.18) / 0.28) + doux((k - 0.68) / 0.26); P.fD = [-0.06, A, 0.17, 0, 0.3]; P.fG = [0.08, A, -0.17, 0, 0.3]; P.h = L(0.79, 0.47, b); P.hx = -0.16 * b; P.pe = L(-0.03, 0.72, b); P.th = 0.15 - 0.3 * b; const y = L(1.02, 0.26, b), x = L(0.33, 0.5, b); P.D = [x, y, 0.21]; P.G = [x, y, -0.21]; P.outil = "caisse"; P.prise = { p: [x + 0.03, y + 0.03, 0], d: [1, 0, 0] }; },
  stack(P, t, s) { const k = cyc(t + s, 3.4), b = 1 - doux((k - 0.15) / 0.25) + doux((k - 0.82) / 0.18), po = cloche(k, 0.42, 0.8); P.fD = [-0.06, A, 0.17, 0, 0.3]; P.fG = [0.08, A, -0.17, 0, 0.3]; P.h = L(0.79, 0.5, b); P.hx = -0.14 * b; P.pe = L(0.05, 0.7, b) + 0.12 * po; P.to = 0.4 * po; P.th = 0.1; const y = L(0.98, 0.22, b) + 0.12 * po, x = L(0.32, 0.5, b) + 0.12 * po; P.D = [x, y, 0.17]; P.G = [x, y, -0.17]; if (k > 0.12 && k < 0.72) { P.outil = "buche"; P.prise = { p: [x, y + 0.05, 0], d: [0, 0, 1] }; } },
  // tenir l'étal, flâner
  stall(P, t, s) { const k = cyc(t + s, 6.5), m = cloche(k, 0.1, 0.4), r = cloche(k, 0.55, 0.85); vivant(P, t, s); P.pe = 0.1 + 0.1 * r; P.th = 0.12 * r; P.D = L3([0.34, 0.95, 0.22], [0.5, 1.12, 0.3], m); P.G = L3([0.34, 0.95, -0.22], [0.46, 1.0, -0.05], r); P.D = L3(P.D, [0.48 + 0.03 * sin(t * 3), 1.0, 0.1], r); P.ty += 0.25 * m; },
  browse(P, t, s) { const k = cyc(t + s, 6), pr = doux(k / 0.16) * (1 - doux((k - 0.8) / 0.16)), re = doux((k - 0.2) / 0.16) * (1 - doux((k - 0.62) / 0.16)); vivant(P, t, s, 0.6); P.pe = 0.12 + 0.16 * pr * (1 - re); P.th = 0.28; P.D = L3(L3([0.1, 0.78, 0.28], [0.54, 0.98, 0.12], pr), [0.3, 1.18, 0.06], re); P.G = L3([0.08, 0.78, -0.28], [0.32, 1.14, -0.06], re); if (re > 0.05) { P.outil = "objet"; P.prise = { p: [(P.D[0] + P.G[0]) / 2, (P.D[1] + P.G[1]) / 2 + 0.03, 0], d: norme([sin(t * 1.4), 0.6, cos(t * 1.4)]) }; } },
  // manger : cuillère de l'écuelle à la bouche
  eat(P, t, s) { assis(P, t, s); repas(P, t, s, 0.47); },
  eatStand(P, t, s) { vivant(P, t, s, 0.7); repas(P, t, s, 0.81); },
  sit(P, t, s) { assis(P, t, s); P.pe = 0.3; P.D = [0.31, 0.62, 0.05]; P.G = [0.31, 0.62, -0.05]; P.th = 0.12 + 0.12 * sin(t * 0.3 + s); },
  swing(P, t, s) { const b = sin(t * 2.3 + s); assis(P, t, s); P.pe = -0.12 + 0.28 * b; P.D = [0.1 + 0.05 * b, 1.0, 0.25]; P.G = [0.1 + 0.05 * b, 1.0, -0.25]; const x = 0.42 + 0.22 * b, y = 0.1 + 0.16 * Math.max(0, b); P.fD = [x, y + A, 0.1, 0.3 * b, 0]; P.fG = [x, y + A, -0.1, 0.3 * b, 0]; P.th = -0.05; },
  warm(P, t, s) { const k = cyc(t + s, 7), f = cloche(k, 0.6, 0.95), q = t * 9; assis(P, t, s); P.pe = 0.34; P.th = 0.05; P.D = L3([0.56, 0.8, 0.13], [0.42, 0.82, 0.03 + 0.03 * sin(q)], f); P.G = L3([0.56, 0.8, -0.13], [0.42, 0.82, -0.03 + 0.03 * sin(q)], f); },
  watch(P, t, s) { const k = cyc(t + s * 2, 8), c = cloche(k, 0.55, 0.9), q = Math.abs(sin(t * 9)); assis(P, t, s); P.pe = 0.22 - 0.1 * c; P.th = -0.08; const m = 0.02 + 0.12 * q; P.D = L3([0.31, 0.62, 0.12], [0.36, 1.02, m], c); P.G = L3([0.31, 0.62, -0.12], [0.36, 1.02, -m], c); P.ty = 0.35 * sin(t * 0.7 + s) * (1 - c); },
  // ballon : jongles du pied
  kick(P, t, s) { const T = 0.95, n = Math.floor((t + s) / T), c = cyc(t + s, T), dr = n & 1, monte = doux((c - 0.55) / 0.45), desc = 1 - doux(c / 0.45), a = dr ? monte : desc, b = dr ? desc : monte, z = 0.05 * (dr ? -1 : 1); P.h = 0.78 + 0.012 * (a + b); P.pe = 0.02 - 0.08 * Math.max(a, b); P.th = 0.35; P.hz = 0.05 * (b - a);
    P.fD = [0.36 * a, A + 0.3 * a, 0.1, 0.15 * a, 0.1]; P.fG = [0.36 * b, A + 0.3 * b, -0.1, 0.15 * b, 0.1]; P.D = [0.05 + 0.1 * (b - a), 0.92 + 0.06 * a, 0.42]; P.G = [0.05 + 0.1 * (a - b), 0.92 + 0.06 * b, -0.42]; P.outil = "ballon"; P.prise = { p: [0.47, 0.5 + 2.4 * c * (1 - c), z * (1 - 2 * c)], d: [sin(t * 4), cos(t * 4), 0], libre: true }; },
  // jeu d'enfant : on sautille, les bras en l'air
  play(P, t, s) { const c = cyc(t + s, 0.62), y = Math.max(0, sin(PI2 * c)), b = doux(sin(t * 0.8 + s) * 3 + 0.5); P.h = 0.77 + 0.1 * y - 0.06 * Math.max(0, -sin(PI2 * c)); P.fD = [0, A + 0.11 * y, 0.12, -0.5 * y, 0.2]; P.fG = [0, A + 0.11 * y, -0.12, -0.5 * y, 0.2]; P.D = L3([0.2, 1.0, 0.32], [0.12, 1.75 + 0.05 * y, 0.28], b); P.G = L3([0.2, 1.0, -0.32], [0.12, 1.75 + 0.05 * y, -0.28], b); P.th = -0.15 * b; P.to = 0.2 * sin(t * 2 + s); },
  // discuter : on parle avec les mains, puis on écoute en hochant la tête
  chat(P, t, s) { const parle = doux(sin(t * 0.55 + s * 2) * 4 + 0.5), a = t * 2.7 + s; vivant(P, t, s); P.fD = [-0.06, A, 0.15, 0, 0.35]; P.hz = 0.035; P.pe += 0.04 * parle; P.th = 0.05 + (1 - parle) * 0.07 * Math.max(0, sin(t * 4.2)); const m = parle * (0.75 + 0.25 * sin(t * 0.9 + s));
    P.D = L3(P.D, [0.34 + 0.05 * sin(a), 1.1 + 0.08 * sin(a * 1.3), 0.2 + 0.08 * cos(a * 0.8)], m); P.G = L3([0.17, 1.02, 0.02], [0.3 + 0.05 * cos(a * 0.9), 1.05 + 0.06 * sin(a * 1.1 + 1), -0.2], m * 0.8); P.to = 0.08 * sin(a * 0.5) * m; },
  // prier : à genoux, mains jointes, on s'incline par moments
  pray(P, t, s) { const k = cyc(t + s, 11), i = cloche(k, 0.6, 0.9, 0.35); deuxGenoux(P, 0.33); P.h += 0.003 * sin(t * 1.4 + s); P.pe = 0.1 + 0.55 * i; P.th = 0.42; P.D = L3([0.23, 0.7, 0.02], [0.45, 0.42, 0.02], i); P.G = [P.D[0], P.D[1], -0.02]; },
  slump(P, t, s) { const k = cyc(t + s, 9), m = cloche(k, 0.35, 0.75, 0.25); P.h = 0.775 + 0.006 * sin(t * 1.1 + s); P.pe = 0.2; P.th = 0.5; P.D = L3([0.16, 0.74, 0.24], [0.3, 1.36, 0.05], m); P.G = L3([0.16, 0.74, -0.24], [0.22, 1.02, 0.08], m); },
  // manifester : poing levé ou pancarte
  protest(P, t, s) { const c = 0.5 + 0.5 * sin(PI2 * t / 0.85 + s); P.fD = [-0.12, A, 0.17, 0, 0.3]; P.fG = [0.12, A, -0.16, 0, 0.2]; P.h = 0.775 + 0.02 * c; P.pe = 0.03; P.th = -0.1; if (sin(s * 7.3) > 0.1) manche(P, "pancarte", [0.27, 0.98 + 0.12 * c, 0.06], [0.05, 1, 0], 0.32); else { P.D = [0.16, 1.5 + 0.22 * c, 0.27]; P.G = [0.26, 1.02 + 0.04 * c, -0.27]; P.to = 0.12 * c; } },
  // exercice : flexions puis sauts écartés
  drill(P, t, s) { const b = cyc(t, 12) < 0.5; if (b) { const k = 0.5 - 0.5 * cos(PI2 * t / 1.7); P.fD = [0, A, 0.19, 0, 0.4]; P.fG = [0, A, -0.19, 0, 0.4]; P.h = 0.79 - 0.34 * k; P.hx = -0.2 * k; P.pe = 0.05 + 0.55 * k; P.th = -0.4 * k; P.D = L3([0.05, 0.8, 0.27], [0.62, 1.0, 0.14], k); P.G = L3([0.05, 0.8, -0.27], [0.62, 1.0, -0.14], k); }
    else { const k = 0.5 - 0.5 * cos(PI2 * t / 0.95), y = Math.abs(sin(PI2 * t / 0.95)) * 0.06, e = 0.09 + 0.24 * k; P.h = 0.79 - 0.04 * k + y; P.fD = [0, A + y, e, -0.4 * y / 0.06 * 0.6, 0.2]; P.fG = [0, A + y, -e, -0.4 * y / 0.06 * 0.6, 0.2]; const a = L(0.25, 2.8, k); P.D = [0.05, 1.29 - 0.55 * cos(a), 0.2 + 0.55 * sin(a)]; P.G = [0.05, P.D[1], -P.D[2]]; } },
  // cigarette : une bouffée de temps en temps
  smoke(P, t, s) { const k = cyc(t + s, 7), b = cloche(k, 0.1, 0.42, 0.35), x = cloche(k, 0.42, 0.62); vivant(P, t, s, 0.7); P.hz = 0.045; P.fG = [0.14, A, -0.17, 0, 0.35]; P.th = 0.05 - 0.22 * x; P.D = L3([0.22, 0.95, 0.27], [0.245, 1.39, 0.045], b); P.G = [0.2, 1.05, 0.12]; P.outil = "cigarette"; P.prise = { p: [P.D[0] + 0.02, P.D[1] + 0.02, P.D[2] - 0.01], d: norme([0.8, 0.4, -0.2]) }; },
  salute(P, t, s) { P.fD = [0, A, 0.05, 0, 0.35]; P.fG = [0, A, -0.05, 0, 0.35]; P.h = 0.815; P.pe = -0.03; P.G = [0, 0.77, -0.27]; const k = doux(cyc(t + s, 6) / 0.12) * (1 - doux((cyc(t + s, 6) - 0.6) / 0.12)); P.D = L3([0, 0.77, 0.27], [0.12, 1.56, 0.17], k); P.pD = [1, 0, 0]; P.tempe = k; P.cD = [-0.45 * (1 - k), -1 + 1.1 * k, 0.75 + 0.25 * k]; P.cG = [-0.45, -1, -0.75]; },
  wave(P, t, s) { vivant(P, t, s, 0.5); const w = sin(t * 7.5 + s); P.D = [0.14, 1.68, 0.36 + 0.12 * w]; P.pD = [0, 0, -1]; P.cD = [0, -0.6, 1]; P.ro = -0.05; P.th = -0.08; },
  // guet : main en visière, on balaie l'horizon
  lookout(P, t, s) { const b = sin(t * 0.55 + s); vivant(P, t, s, 0.3); P.fD = [-0.12, A, 0.15, 0, 0.35]; P.to = 0.22 * b; P.ty = 0.45 * b; P.pe = 0.06; P.pD = [1, 0, 0]; P.tempe = 1; P.D = [0.2, 1.555, 0.09 - 0.06 * b]; P.cD = [0.2, -0.4, 1]; P.G = [0.1, 0.93, -0.23]; },
  brace(P, t, s) { P.fD = [-0.28, 0.1, 0.13, -0.6, 0.1]; P.fG = [0.24, A, -0.14, 0, 0.1]; P.h = 0.58 + 0.004 * sin(t * 15); P.pe = 0.42; P.th = -0.3; P.D = [0.52, 0.98, 0.13]; P.G = [0.52, 0.98, -0.13]; P.ty = 0.3 * sin(t * 0.8 + s); },
  // fouiller : à genou, on tâte puis on range
  search(P, t, s) { const k = cyc(t + s, 4.2), r = cloche(k, 0.68, 0.95), a = t * 2.4 + s; aGenou(P); P.pe = 0.72 - 0.25 * r; P.th = 0.28; P.to = 0.12 * sin(a * 0.5); P.D = L3([0.52 + 0.08 * sin(a), 0.2 + 0.03 * sin(a * 2), 0.12 + 0.08 * cos(a)], [0.12, 0.62, 0.24], r); P.G = [0.52 + 0.08 * cos(a * 0.9), 0.2 + 0.03 * cos(a * 2), -0.12 + 0.06 * sin(a)]; },
  // lire un panneau : main au menton, puis on suit du doigt
  bill(P, t, s) { const k = cyc(t + s, 7), q = cloche(k, 0.55, 0.9); vivant(P, t, s, 0.5); P.th = -0.06; P.G = [0.2, 1.04, 0.1]; P.D = L3([0.235, 1.33, 0.05], [0.56, 1.36 - 0.1 * (k - 0.55), 0.14 - 0.5 * (k - 0.72)], q); },
  gunSit(P, t, s) { assis(P, t, s); P.pe = 0.24; P.th = -0.05; P.D = [0.52, 0.98, 0.12]; P.G = [0.52, 0.98, -0.12]; },
  gunKneel(P, t, s) { aGenou(P); P.pe = 0.32; P.D = [0.52, 0.82, 0.1]; P.G = [0.5, 0.7, -0.1]; },
  // pioche (construire, extraire) : même balancement que l'outil du jeu
  pioche(P, t, s) { const k = cyc(t, 1.6), l = k < 0.55 ? doux(k / 0.55) : 1 - Math.pow(borne((k - 0.55) / 0.16), 1.7); fente(P, 1.1); P.h -= 0.05 * (1 - l); P.pe = 0.52 - 0.6 * l; P.th = 0.2; P.to = -0.12 * l; manche(P, "pioche", L3([0.32, 0.8, 0.04], [0.04, 1.5, 0.14], l), dirV(L(-0.35, 2.25, l)), L(0.14, 0.36, l)); },

  // ------------------------------------------------------------------------------------------------ soins ; (0,55 ; 0,2) = le blessé, juste devant les genoux
  // pansement : une main tient, l'autre enroule la bande
  bandage(P, t, s) { const a = t * 4.6; deuxGenoux(P, 0.38); P.pe = 0.6; P.th = 0.35; P.to = 0.05 * sin(a); P.G = [0.5, 0.29, -0.1]; P.D = [0.5 + 0.07 * cos(a), 0.31 + 0.075 * sin(a), 0.03]; P.outil = "bande"; P.prise = { p: P.D, d: [0, 0, 1] }; },
  // attelle : on pose, on serre les sangles
  splint(P, t, s) { const k = cyc(t, 1.5), q = cloche(k, 0.35, 0.95); deuxGenoux(P, 0.38); P.pe = 0.62 - 0.1 * q; P.th = 0.35; P.D = L3([0.5, 0.25, 0.05], [0.4, 0.42, 0.24], q); P.G = L3([0.5, 0.25, -0.05], [0.4, 0.42, -0.24], q); P.outil = "attelle"; P.prise = { p: [0.55, 0.22, 0], d: [0, 0, 1], libre: true }; },
  // stabiliser : les deux mains appuient sur la plaie, on surveille le visage
  stabilise(P, t, s) { const a = sin(t * 5); deuxGenoux(P, 0.42); P.pe = 0.74 + 0.02 * a; P.th = 0.2; P.ty = 0.55 * doux(sin(t * 1.6) * 3 - 1.5); P.D = [0.54, 0.24 + 0.006 * a, 0.02]; P.G = [0.55, 0.27 + 0.006 * a, -0.02]; P.outil = "compresse"; P.prise = { p: [0.55, 0.21, 0], d: [0, 1, 0], libre: true }; },
  // réanimer : massage cardiaque, bras tendus, 110 par minute, et on écoute la respiration
  revive(P, t, s) { const k = cyc(t, 6.6), e = cloche(k, 0.83, 1, 0.3), c = 0.5 - 0.5 * cos(PI2 * t * 1.85), m = 1 - e; deuxGenoux(P, 0.5); P.hx = -0.06; P.pe = L(0.72 + 0.06 * c, 1.05, e); P.th = L(0.25, 0.1, e); P.ty = 0.9 * e; P.D = [0.56, 0.3 - 0.05 * c * m, 0.012]; P.G = [0.56, 0.325 - 0.05 * c * m, -0.012]; P.massage = c * m; },
  // soigner : on prend dans la trousse, puis on traite la plaie
  heal(P, t, s) { const k = cyc(t + s, 4), pr = cloche(k, 0, 0.36); deuxGenoux(P, 0.38); P.pe = 0.58 - 0.08 * pr; P.th = 0.3; P.to = -0.45 * pr; P.ty = -0.2 * pr; P.G = [0.5, 0.27, -0.1]; P.D = L3([0.52 + 0.02 * sin(t * 5), 0.28 + 0.015 * sin(t * 7), 0.03], [0.22, 0.24, 0.42], pr); P.outil = "seringue"; P.prise = { p: P.D, d: norme([0.4, -1, -0.2]) }; P.trousse = [0.3, 0, 0.5]; },
  // soigner quelqu'un debout : on bande le bras
  healDebout(P, t, s) { const a = t * 4.2; vivant(P, t, s, 0.3); fente(P, 0.4); P.pe = 0.14; P.th = 0.24; P.G = [0.44, 1.12, -0.1]; P.D = [0.45 + 0.06 * cos(a), 1.13 + 0.07 * sin(a), 0.02]; P.outil = "bande"; P.prise = { p: P.D, d: [0, 0, 1] }; },
  // se soigner soi-même : assis au sol, on bande sa cuisse
  soiMeme(P, t, s) { const a = t * 4.4; P.h = 0.14; P.hx = -0.12; P.fD = [0.4, A, 0.14, 0, 0.1]; P.fG = [0.62, 0.08, -0.14, 0.7, 0.2]; P.pe = 0.32; P.th = 0.35; P.G = [0.26, 0.42, 0.02]; P.D = [0.27 + 0.03 * cos(a), 0.4 + 0.1 * sin(a), 0.16 + 0.1 * cos(a)]; P.outil = "bande"; P.prise = { p: P.D, d: [1, 0, 0] }; },
  // regarnir la trousse
  trousse(P, t, s) { const k = cyc(t + s, 2), q = 0.5 - 0.5 * cos(PI2 * k); aGenou(P); P.pe = 0.5; P.th = 0.35; P.to = 0.4 - 0.8 * q; P.D = L3([0.5, 0.45, -0.25], [0.45, 0.24, 0.2], q); P.G = [0.42, 0.24, 0.02]; P.trousse = [0.48, 0, 0.16]; },
  // blessé conscient au sol, couché sur le dos : une main sur la plaie, il respire fort et bouge une jambe
  aTerre(P, t, s) { const r = sin(t * 3.1 + s), g = doux(sin(t * 0.7 + s) * 2); P.couche = true; P.D = [0.17 + 0.012 * r, 1.0, 0.0]; P.G = [0.18 + 0.012 * r, 0.94, -0.02]; P.kd = [0, -0.4, 1]; P.th = 0.12 + 0.12 * g; P.ty = 0.3 * sin(t * 0.9 + s); P.fD = [-0.04, 0.12 + 0.24 * g, 0.13, -1.1 * g, 0.15]; P.fG = [-0.02, 0.05, -0.13, 0.1, 0.4]; P.ro = 0.05 * sin(t * 0.8 + s); },
  // blessé porté sur les épaules, puis traîné sur le dos : corps inerte
  blesseEpaules(P, t, s) { const b = 0.03 * sin(t * 6); P.couche = true; P.h = 0.82; P.pe = 0.16; P.th = 0.45 + b; P.D = [0.56, 1.16 + b, 0.2]; P.G = [0.55, 1.2 - b, -0.16]; P.kd = [0, 0.6, 1]; P.fD = [0.44 + b, 0.28, 0.12, -0.7, 0.1]; P.fG = [0.42 - b, 0.24, -0.1, -0.7, 0.1]; },
  blesseTraine(P, t, s) { const b = 0.04 * sin(t * 4.5); P.couche = true; P.h = 0.82; P.pe = 0.1; P.th = -0.1; P.ty = 0.35 + b * 2; P.ro = b; P.D = [-0.03, 0.86, 0.42 + b]; P.G = [0.12, 0.98, -0.12]; P.fD = [-0.05, 0.05, 0.15 + b, 0.1, 0.5]; P.fG = [-0.05, 0.07, -0.12 + b, 0.1, 0.5]; },
  // ------------------------------------------------------------------------------------------------ porter un blessé
  // sur les épaules : un bras passe derrière le genou et tient le poignet du blessé
  porteur(P, t, s, u) { P.marche = true; P.pe = 0.24; P.th = -0.12; P.D = [0.3, 1.13, 0.2]; P.G = [0.24, 1.05, -0.3]; P.h = 0.785; },
  // traîner à couvert : on tire par la sangle du gilet, le corps penché en avant
  traineur(P, t, s, u) { P.marche = true; P.pe = 0.46; P.to = -0.5; P.ty = 0.25 + 0.2 * sin(t * 1.3); P.th = -0.25; P.D = [-0.3, 0.72, 0.16]; P.G = [0.32, 0.95, -0.3]; P.h = 0.75; },
  // caisse dans les bras en marchant
  caisse(P, t, s) { P.marche = true; P.pe = -0.04; P.th = 0.05; P.D = [0.34, 1.0, 0.21]; P.G = [0.34, 1.0, -0.21]; P.outil = "caisse"; P.prise = { p: [0.37, 1.03, 0], d: [1, 0, 0] }; },
};
function repas(P, t, s, h) { const k = cyc(t + s, 3.4), b = cloche(k, 0.3, 0.72, 0.38), y = h - 0.81; P.pe = 0.14; P.th = 0.28 - 0.16 * b; P.G = [0.27, 1.02 + y, -0.07]; P.D = L3([0.31, 1.07 + y + 0.01 * sin(t * 6), 0.0], [0.245, 1.4 + y, 0.02], b); P.kd = [0, -0.7, 1]; P.outil = "ecuelle"; P.prise = { p: P.G, d: [0, 1, 0] }; P.outil2 = "cuillere"; P.prise2 = { p: P.D, d: norme([-0.35, 0.1, -1]) }; }

// ------------------------------------------------------------------------------------------------ vrais mouvements humains
// Ces actions jouent un mouvement enregistré sur un acteur (captures.js), posé sur le squelette articulé. Les autres restent calculées.
// main « 2 » : outil tenu à deux mains (sol = la tête touche le sol) ; « D » : outil dans la main droite, orienté par le pouce ou par d.
const JEU = {
  chop: { clips: ["chop"], outil: "hache", deux: "pouce", l: 0.66, e: 0.2, vit: 0.72 }, saw: { clips: ["saw"], outil: "scie", d: [1, -0.22, 0.05] },
  shovel: { clips: ["shovel"], outil: "pelle", deux: "mains", l: 1.2 }, compost: { clips: ["compost"], outil: "fourche", deux: "mains", l: 1.25 },
  hoe: { clips: ["hoe"], outil: "houe", deux: "mains", l: 1.08, sol: true }, sweep: { clips: ["sweep", "sweep2"], outil: "balai", deux: "mains", l: 1.2, sol: true },
  garden: { clips: ["garden"], outil: "transplantoir", d: [0.35, -1, 0] }, search: { clips: ["search"] }, work: { clips: ["work"] },
  fix: { clips: ["fix"], outil: "marteau", pouce: true }, tinker: { clips: ["tinker"], outil: "cle", pouce: true },
  eat: { clips: ["eat"], repas: true, assis: true }, eatStand: { clips: ["eatStand", "eat"], repas: true }, warm: { clips: ["warm"], assis: true },
  smoke: { clips: ["smoke"], outil: "cigarette", bouche: true, d: [0.8, 0.4, -0.2] }, chat: { clips: ["chat", "chat2"] }, slump: { clips: ["slump"] }, drill: { clips: ["drill"] },
};
export const REELS = Object.keys(JEU);
const BUF = new Float64Array(N);
function lireCapture(nom, t) {
  const A = donnees(), [o, n] = CLIPS[nom], x = (((t * FPS) % n) + n) % n, i = Math.floor(x), f = x - i, a = (o + i) * N, b = (o + ((i + 1) % n)) * N;
  for (let k = 0; k < N; k++) BUF[k] = (A[a + k] * (1 - f) + A[b + k] * f) / 8000; return BUF;
}
const BOUCHE = [0.2, 1.4, 0.03];
function capturer(P, nom, t, s, id) {
  const J = JEU[nom], q = lireCapture(J.clips[id % J.clips.length], t * (J.vit || 1) * (0.93 + 0.14 * ((id * 0.618) % 1)) + s * 2);
  const v = (i) => [q[i], q[i + 1], q[i + 2]]; P.reel = true;
  P.D = v(11); P.cD = v(14); P.pD = v(17); P.G = v(20); P.cG = v(23); P.pG = v(26); P.th = Math.min(0.55, q[9]); P.ty = Math.max(-0.85, Math.min(0.85, q[10]));
  if (J.assis) { const y = 0.47; assis(P, 0, s, y); const pe = q[3] * 0.75 + 0.06, dy = y - q[1], dx = P.hx - q[0]; P.pe = pe; P.ro = q[4]; P.to = q[5]; P.th = Math.min(0.55, q[9]); P.D = v(11); P.G = v(20); for (const m of [P.D, P.G]) { m[0] += dx; m[1] += dy; } if (J.repas) P.G[1] -= 0.1; }
  else { P.hx = q[0]; P.h = Math.min(0.835, q[1]); P.hz = q[2]; P.pe = q[3]; P.ro = q[4]; P.to = q[5]; P.bp = v(6); P.fD = [q[29], q[30], q[31], q[32], q[33]]; P.kD = v(34); P.fG = [q[37], q[38], q[39], q[40], q[41]]; P.kG = v(42);
    for (const [k, f, c] of [["kD", P.fD, 1], ["kG", P.fG, -1]]) { const a = [cos(f[4]), 0, c * sin(f[4])], q = P[k], av = Math.max(0.55, q[0] * a[0] + q[2] * a[2]), la = Math.max(-0.3, Math.min(0.3, -q[0] * a[2] + q[2] * a[0])); P[k] = [a[0] * av - a[2] * la, q[1], a[2] * av + a[0] * la]; } }
  const by = J.assis ? 0.47 - 0.81 : 0;
  if (J.bouche) P.D[1] = Math.min(P.D[1], 1.43);
  if (J.deux) {
    // l'outil suit la ligne des deux mains (ou des pouces quand elles se touchent) ; les mains glissent sur le manche
    const mi = L3(P.D, P.G, 0.5), pc = norme([P.pD[0] + P.pG[0], P.pD[1] + P.pG[1], P.pD[2] + P.pG[2]]); let bas = J.deux === "pouce" ? -1 : P.D[1] >= P.G[1] ? 1 : -1; if (J.deux === "mains") bas = 1;
    const bu = [P.hx + 0.5 * sin(P.pe), P.h + 0.5 * cos(P.pe), 0], br = norme([mi[0] - bu[0], mi[1] - bu[1], mi[2] * 0.3]), wp = 0.15 + 1.1 * doux((mi[1] - 1.15) / 0.45);
    let d = J.deux === "pouce" ? norme([br[0] + pc[0] * wp, br[1] + pc[1] * wp, (br[2] + pc[2] * wp) * 0.4]) : norme([P.G[0] - P.D[0], P.G[1] - P.D[1], P.G[2] - P.D[2]]); const e = J.e || Math.max(0.24, Math.hypot(P.G[0] - P.D[0], P.G[1] - P.D[1], P.G[2] - P.D[2]) * 1.15);
    const haut = [mi[0] - d[0] * e / 2, mi[1] - d[1] * e / 2, mi[2] - d[2] * e / 2], dy = (0.02 - haut[1]) / J.l;
    if (J.sol || d[1] < dy) { const y = Math.max(-0.97, dy), h = Math.hypot(d[0], d[2]) || 1, r = Math.sqrt(1 - y * y); d = [d[0] / h * r, y, d[2] / h * r]; }
    const autre = [haut[0] + d[0] * e, haut[1] + d[1] * e, haut[2] + d[2] * e]; P.outil = J.outil; P.prise = { p: haut, d };
    if (bas > 0) { P.D = haut; P.G = autre; } else { P.G = haut; P.D = autre; }
  } else if (J.outil) { P.outil = J.outil; P.prise = { p: P.D, d: norme(J.pouce ? P.pD : J.d) }; }
  if (J.repas || J.bouche) {   // la main arrive bien à la bouche de ce personnage
    const b = [BOUCHE[0] + (J.assis ? P.pe * 0.5 : P.pe * 0.6), BOUCHE[1] + by, BOUCHE[2]], d = Math.hypot(P.D[0] - b[0], P.D[1] - b[1], P.D[2] - b[2]), w = 1 - doux((d - 0.12) / (J.bouche ? 0.2 : 0.14)); P.D = L3(P.D, b, w); P.bouche = w;
  }
  if (J.bouche) P.prise.p = [P.D[0] + 0.02, P.D[1] + 0.02, P.D[2] - 0.01];
  if (J.repas) { if (!J.assis) P.G[1] -= 0.07; P.outil = "ecuelle"; P.prise = { p: P.G, d: [0, 1, 0] }; P.outil2 = "cuillere"; P.prise2 = { p: P.D, d: norme([-0.35, 0.1, -1]) }; }
}
export const REGLAGE = { calcule: false };
export const NOMS = Object.keys(ACTES);

export function poser(nom, t, id = 0, u = null) { const f = ACTES[nom]; if (!f) return null; const P = nouvellePose(); const s = (id * 1.618) % 6.28; if (JEU[nom] && !REGLAGE.calcule && !u?._calcule) capturer(P, nom, t, s, id); else f(P, t, s, u); P.nom = nom; return P; }

// ------------------------------------------------------------------------------------------------ quelle action joue cette personne ?
const SOINS = new Set(["bandage", "splint", "stabilise", "revive", "heal"]);
export const patientDe = (u) => (u.order?.type === "medTreat" && u.order.kneel ? u.order.p : null);
export const mortDe = (u) => !!(u.dead || u._dead);
export function gesteDe(u, colon) {
  if (u.carriedBy) return u.carriedBy.order?.step === "drag" ? "blesseTraine" : "blesseEpaules";
  if (mortDe(u)) return null;
  if (u.downed || u._downed) return "aTerre";
  const o = u.order, an = u.anim || {};
  if (u.mounted || u.boarded || (u.prone || 0) > 0.3) return null;
  if (u.carrying) return o?.step === "drag" ? "traineur" : "porteur";
  if (u.target || an.throwT > 0 || u.reloading > 0) return null;
  if (o?.kneel) {
    if (o.type === "medTreat") { const p = o.p; if (p === u) return "soiMeme"; if (!SOINS.has(o.step)) return null; return p && !p.downed && !p._downed ? "healDebout" : o.step; }
    if (o.type === "medAidNpc") return "healDebout";
    if (u.toolSwing == null) return o.type === "loot" || o.type === "lootBody" || o.type === "takeGear" || o.type === "ammoBody" ? "search" : o.type === "build" || o.type === "repair" || o.type === "salvage" ? "setup" : null;
  }
  if (o?.type === "medRefill" && !u.path && o.work > 0) return "trousse";
  if (colon) { if (u.toolSwing != null) return "pioche"; if (u.crate || u._dutyCrate) return "caisse"; }
  if (u.toolSwing != null) return null;
  const a = u.act && (an.actW || 0) > 0.05 && an.act === u.act ? u.act : null;
  return a && a in ACTES && !(!colon && (a === "gunSit" || a === "gunKneel")) ? a : null;
}
// poids 0 → 1 du geste en cours, avec un fondu entre deux gestes ; r garde l'état de la personne
export function suivreGeste(r, u, colon, dt, t) {
  let n = gesteDe(u, colon); const g = r.geste || (r.geste = { nom: null, w: 0, t0: 0, sol: 0 });
  g.sol = u.downed || u._downed ? g.sol + dt : 0; if (n === "aTerre" && g.nom !== n && g.sol < 1.8) n = null;   // on laisse d'abord finir la chute
  if (n !== g.nom) { if (g.w > 0.02 && g.nom) { g.w = Math.max(0, g.w - dt * 6); } else { g.nom = n; g.w = 0; g.t0 = t; } }
  else if (n) g.w = Math.min(1, g.w + dt * 4);
  g.k = doux(g.w); g.P = g.nom && g.k > 0 ? poser(g.nom, t, u.id || 0, u) : null;
  return g.P ? g : null;
}

// ------------------------------------------------------------------------------------------------ matrices (colonnes, comme Three.js)
// buste : repère du corps → repère de la poitrine (origine au bassin)
export function matBuste(P, o) {
  const c = Math.cos(P.to), s = Math.sin(P.to), a = Math.cos(-P.pe), b = Math.sin(-P.pe), e = Math.cos(P.ro), f = Math.sin(P.ro);
  // Ry(to) · Rz(-pe) · Rx(ro)
  const m = [[a, b, 0], [-b * e, a * e, f], [b * f, -a * f, e]];
  for (let i = 0; i < 3; i++) { const v = m[i]; o[i * 4] = c * v[0] + s * v[2]; o[i * 4 + 1] = v[1]; o[i * 4 + 2] = -s * v[0] + c * v[2]; o[i * 4 + 3] = 0; }
  o[12] = P.hx; o[13] = P.h; o[14] = P.hz; o[15] = 1; return o;
}
export function versLocal(m, p, o) { const x = p[0] - m[12], y = p[1] - m[13], z = p[2] - m[14]; o[0] = m[0] * x + m[1] * y + m[2] * z; o[1] = m[4] * x + m[5] * y + m[6] * z; o[2] = m[8] * x + m[9] * y + m[10] * z; return o; }
// matrice d'un outil : p = prise, d = direction vers la tête (axe -y de l'outil) ; plan = côté gardé vers le ciel
export function matOutil(p, d, o) {
  const y = [-d[0], -d[1], -d[2]]; let r = Math.abs(y[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]; const q = r[0] * y[0] + r[1] * y[1] + r[2] * y[2]; let x = norme([r[0] - q * y[0], r[1] - q * y[1], r[2] - q * y[2]]);
  if (Math.abs(y[1]) <= 0.95 && x[1] < 0) x = x.map((v) => -v); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  o[0] = x[0]; o[1] = x[1]; o[2] = x[2]; o[3] = 0; o[4] = y[0]; o[5] = y[1]; o[6] = y[2]; o[7] = 0; o[8] = z[0]; o[9] = z[1]; o[10] = z[2]; o[11] = 0; o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o;
}

// ------------------------------------------------------------------------------------------------ place dans le monde
// Repère du jeu : z = avant, x = gauche. W = matrice de la personne (tableau de 16) ; elle est corrigée sur place.
export const TJ = [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1], TJI = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];
const m4 = () => new Float64Array(16), mult = (a, b, o) => { for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return o; };
const X1 = m4(), X2 = m4(), X3 = m4(), X4 = m4();
export function lacetMat(yaw, e, x, y, z, o) { const c = Math.cos(yaw) * e, s = Math.sin(yaw) * e; o.fill(0); o[0] = c; o[2] = -s; o[5] = e; o[8] = s; o[10] = c; o[12] = x; o[13] = y; o[14] = z; o[15] = 1; return o; }
export function meler(a, b, k, o) {                      // mélange de deux placements (colonnes remises d'équerre)
  const e = Math.hypot(b[4], b[5], b[6]) || 1; for (let i = 0; i < 16; i++) X4[i] = L(a[i], b[i], k);
  let y = norme([X4[4], X4[5], X4[6]]), z = [X4[8], X4[9], X4[10]]; const q = z[0] * y[0] + z[1] * y[1] + z[2] * y[2]; z = norme([z[0] - q * y[0], z[1] - q * y[1], z[2] - q * y[2]]);
  const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; for (let i = 0; i < 3; i++) { o[i] = x[i] * e; o[4 + i] = y[i] * e; o[8 + i] = z[i] * e; o[12 + i] = X4[12 + i]; } o[3] = o[7] = o[11] = 0; o[15] = 1; return o;
}
const solSous = (u, W) => { const g = window.__game; const h = typeof g?.groundY === "function" ? g.groundY(W[12], W[14]) : null; return Number.isFinite(h) ? h : u.gy || 0; };
export function placer(u, geste, W) {
  const P = geste.P, k = geste.k, e = u.mesh.scale.y || 1, an = u.anim;
  // le jeu abaisse déjà le corps pendant une action (assis, à genoux) : nos poses partent du sol
  if (u.act && an?.act && an.actW > 0 && an.fp) W[13] -= (an.fp.hip || 0) * an.actW * e;
  const p = u.carriedBy;
  if (p?.mesh) {
    // accroché au porteur : sur les épaules, ou tiré derrière lui
    const Pp = poser(P.nom === "blesseTraine" ? "traineur" : "porteur", 0, 0), ep = p.mesh.scale.y || 1, b = 0.012 * Math.sin((p.walkT || 0) * 2); let C;
    if (P.nom === "blesseTraine") { const a = 0.42, c = Math.cos(a), s = Math.sin(a); C = [-s, c, 0, 0, c, s, 0, 0, 0, 0, -1, 0, -1.55, -0.03, 0.16, 1]; }
    else { matBuste(Pp, X1); C = [0, -1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0.02, 1.47 + b, 0.18 + 0.82, 1]; }
    lacetMat(p.mesh.rotation.y, ep, p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, X1); mult(X1, TJ, X2); mult(X2, C, X1); mult(X1, TJI, X2); W.set ? W.set(X2) : X2.forEach((v, i) => (W[i] = v)); return 1;
  }
  if (P.nom === "aTerre") { // il se retourne sur le dos
    const a = Math.PI * k, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const x = W[i], z = W[8 + i]; W[i] = c * x - s * z; W[8 + i] = s * x + c * z; } return 1; }
  const q = patientDe(u); if (!q?.mesh || q === u) return 1;
  const Q = q.mesh.position, dx = W[12] - Q.x, dz = W[14] - Q.z; let x, z, yaw, sg = 1;
  if (P.nom === "healDebout") { const d = Math.hypot(dx, dz) || 1; if (d > 2.7) return 1; x = Q.x + (dx / d) * 0.6 * e; z = Q.z + (dz / d) * 0.6 * e; yaw = Math.atan2(-dx, -dz); }
  else {
    const y = q.mesh.rotation.y, ax = Math.sin(y), az = Math.cos(y), h = (P.nom === "splint" ? 0.5 : P.nom === "bandage" ? 0.95 : 1.14) * (q.mesh.scale.y || 1), cx = Q.x + ax * h, cz = Q.z + az * h, px = az, pz = -ax, c = (W[12] - cx) * px + (W[14] - cz) * pz >= 0 ? 1 : -1;
    x = cx + px * c * 0.55 * e; z = cz + pz * c * 0.55 * e; if (Math.hypot(x - W[12], z - W[14]) > 3) return 1; yaw = Math.atan2(-px * c, -pz * c); sg = ax * Math.cos(yaw) - az * Math.sin(yaw) >= 0 ? 1 : -1;
  }
  X3.set(W); lacetMat(yaw, e, x, solSous(q, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, x, 0, z]), z, X1); meler(X3, X1, k, W); P.ty *= sg; return sg;
}

// gestes où la main s'appuie à plat (paume vers le bas) : R = droite, L = gauche
export const APLAT = { stabilise: "RL", revive: "RL", search: "RL", bandage: "L", heal: "L", splint: "RL", garden: "L", sit: "RL", soiMeme: "L", healDebout: "L", wash: "RL", work: "RL" };

// ------------------------------------------------------------------------------------------------ articulations
// Le coude est une charnière d'axe n (avant-bras de direction e). Main au repos : pouce côté pli du coude. On limite la torsion (80°, partagée
// entre avant-bras et poignet) et la flexion du poignet. idx = direction voulue du pouce (null = repos) ; deuxSens = l'outil peut être tenu dans les deux sens.
const croix3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const tourner = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = croix3(k, v), d = pt(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
const TORSION = 1.35, PLAT = 1.15;
export function poignet(e, n, idx, doigts, deuxSens, etat) {
  let f = e, axe = null, a = 0; if (doigts) { a = Math.acos(Math.max(-1, Math.min(1, pt(e, doigts)))); axe = croix3(e, doigts); if (Math.hypot(...axe) > 1e-4) { axe = norme(axe); a = Math.min(a, PLAT); if (etat) { etat.a = (etat.a || 0) + (a - (etat.a || 0)) * 0.2; a = etat.a; } f = tourner(e, axe, a); } else axe = null; }
  const i0 = norme(croix3(n, e)); let th = 0;
  if (idx) {
    const v = axe ? tourner(idx, axe, -a) : idx, q = pt(v, e), l = Math.sqrt(Math.max(0, 1 - q * q));      // loin de l'axe de l'avant-bras, sinon la direction n'a pas de sens
    if (l > 0.25) {
      th = Math.atan2(pt(v, croix3(e, i0)), pt(v, i0));
      if (deuxSens) { const autre = th > 0 ? th - Math.PI : th + Math.PI; let k = Math.abs(autre) < Math.abs(th) ? 1 : 0; if (etat) { if (etat.t == null) etat.t = Math.abs(th) < Math.abs(autre) ? th : autre; k = Math.abs(autre - etat.t) < Math.abs(th - etat.t) ? 1 : 0; if (Math.abs(k ? autre : th) > 2.1) k = 1 - k; } if (k) th = autre; }
      th = Math.max(-TORSION, Math.min(TORSION, th)) * doux((l - 0.25) / 0.35);
    }
  }
  if (etat) { etat.t = etat.t == null ? th : etat.t + (th - etat.t) * 0.35; th = etat.t; }                  // pas de saut du poignet
  let i = tourner(i0, e, th); if (axe) i = tourner(i, axe, a);
  return { f, i, mi: tourner(i0, e, th * 0.5), th };
}
// direction voulue du pouce et des doigts pour une main (repère du corps) ; droite = true ou false
export function tenue(P, droite) {
  const m = droite ? P.D : P.G, pr = P.prise, o = P.outil, large = /caisse|buche|objet|bande/.test(o || "");
  if (APLAT[P.nom]?.includes(droite ? "R" : "L")) return { idx: [0.15, 0, droite ? -1 : 1], doigts: [1, -0.12, droite ? -0.15 : 0.15], deux: false };
  if (droite && P.tempe) return { idx: P.pD, doigts: [0.25, 0.35, -1], deux: false };
  if (o === "ecuelle" && !droite) return { idx: [0.2, 0.9, -0.3], doigts: null, deux: false };
  if (pr && !pr.libre && !large && (pr.p === m || (o && P.prise.p !== (droite ? P.G : P.D)) || JEU[P.nom]?.deux || DEUX.has(o))) return { idx: pr.d, doigts: null, deux: true };
  return { idx: (droite ? P.pD : P.pG) || null, doigts: null, deux: false };
}
const DEUX = new Set(["houe", "hache", "pioche", "pelle", "fourche", "balai", "pancarte"]);
