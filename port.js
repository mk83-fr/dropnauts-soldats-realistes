// Port de l'arme au repos et en marche : en travers de la poitrine, canon vers le bas ; elle remonte dès qu'il faut s'en servir.
// L'arme et les deux mains sont déplacées ensemble, donc les mains restent sur l'arme. Repère du buste du jeu : z = avant, y = haut.
import { mat, mul } from "./membres.js?v=1.5.3";
const COURTES = /Revolver|Pistol|Rpg|AtMissile|Recoilless|Thermobaric|Mortar|Knife|Launcher/i;
const norme = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const DIR = norme([-0.78, -0.5, 0.37]), HAUT = [-0.3, 0.75, 0.6], POIGNEE = [0.15, 0.25, 0.235];
const lerp = (a, b, t) => a + (b - a) * t, base = mat(), inv = mat();

// 0 = position du jeu, 1 = arme en travers
export function poidsPort(u, r, dt, t) {
  const a = u.anim || {}, G = r.G;
  const occupe = u.target || (a.aim || 0) > 0.05 || u.reloading > 0 || a.throwT > 0 || u.carrying || u.toolSwing != null || u.dead || u.downed || u.carriedBy || u.mounted || (u.prone || 0) > 0.1 || a.mk || a.mort || u.disarm > t || (a.vault || 0) > 0.05 || (a.blindW || 0) > 0.01 || (a.actW || 0) > 0.1;
  if (occupe) r.pret = t + 1.2;                                    // reste prêt un instant après la dernière cible
  const libre = !occupe && t >= (r.pret || 0) && G.course < 0.35 && a.hlId && !COURTES.test(a.hlId);
  const v = libre ? 3 : 11; r.port = (r.port || 0) + ((libre ? 1 : 0) - (r.port || 0)) * Math.min(1, dt * v);
  if (r.port < 0.004) r.port = 0;
}
// Matrice de déplacement (repère du buste) à appliquer à l'arme et aux mains ; prise = poignée de l'arme dans son repère
export function deplacement(u, r, o) {
  const H = u.anim?.hl, w = r.port; if (!w || !H) return null;
  const s = w * w * (3 - 2 * w), d = norme([lerp(H[0], DIR[0], s), lerp(H[1], DIR[1], s), lerp(H[2], DIR[2], s)]);
  let h = [lerp(H[4], HAUT[0], s), lerp(H[5], HAUT[1], s), lerp(H[6], HAUT[2], s)]; const c = norme(croix(d, h)); h = croix(c, d);
  // point de prise : le jeu a posé la poignée en H * grip ; le jeu la met dans la main gauche
  const al = u.anim.al, m = al && al[3], g = m ? [m[12] - m[4] * 0.27, m[13] - m[5] * 0.27, m[14] - m[6] * 0.27] : [0.13, 0.2, 0.26];
  const q = [lerp(g[0], POIGNEE[0], s), lerp(g[1], POIGNEE[1], s), lerp(g[2], POIGNEE[2], s)];
  base[0] = d[0]; base[1] = d[1]; base[2] = d[2]; base[4] = h[0]; base[5] = h[1]; base[6] = h[2]; base[8] = c[0]; base[9] = c[1]; base[10] = c[2]; base[12] = base[13] = base[14] = 0; base[15] = 1;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) inv[i + j * 4] = H[j + i * 4]; inv[15] = 1;
  mul(base, inv, o); o[12] = q[0] - (o[0] * g[0] + o[4] * g[1] + o[8] * g[2]); o[13] = q[1] - (o[1] * g[0] + o[5] * g[1] + o[9] * g[2]); o[14] = q[2] - (o[2] * g[0] + o[6] * g[1] + o[10] * g[2]);
  return o;
}

// Arme rangée pendant un geste : en bandoulière dans le dos, ou sur la poitrine quand on porte quelqu'un sur les épaules.
const norme3 = norme, DOS = { d: norme([0.42, 0.9, 0.05]), h: [-0.9, 0.42, 0.1] }, VENTRE = { d: norme([-0.84, -0.53, 0.12]), h: [-0.5, 0.8, 0.2], p: [0.16, 0.2, 0.2] };
export function auDos(u, k, devant, sac, o) {
  const H = u.anim?.hl; if (!H) return null; const s = k * k * (3 - 2 * k), c0 = devant ? VENTRE : DOS, P = devant ? VENTRE.p : [-0.1, 0.12, sac || -0.17];
  const d = norme3([lerp(H[0], c0.d[0], s), lerp(H[1], c0.d[1], s), lerp(H[2], c0.d[2], s)]); let h = [lerp(H[4], c0.h[0], s), lerp(H[5], c0.h[1], s), lerp(H[6], c0.h[2], s)]; const c = norme3(croix(d, h)); h = croix(c, d);
  const al = u.anim.al, m = al && al[3], g = m ? [m[12] - m[4] * 0.27, m[13] - m[5] * 0.27, m[14] - m[6] * 0.27] : [0.13, 0.2, 0.26];
  if (H[12] || H[13] || H[14]) { g[0] = H[12]; g[1] = H[13]; g[2] = H[14]; }
  base.fill(0); for (let i = 0; i < 3; i++) { base[i] = d[i]; base[4 + i] = h[i]; base[8 + i] = c[i]; } base[15] = 1; inv.fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) inv[i + j * 4] = H[j + i * 4]; inv[15] = 1;
  mul(base, inv, o); const q = [0, 1, 2].map((i) => lerp(g[i], P[i], s)); for (let i = 0; i < 3; i++) o[12 + i] = q[i] - (o[i] * g[0] + o[4 + i] * g[1] + o[8 + i] * g[2]); return o;
}
