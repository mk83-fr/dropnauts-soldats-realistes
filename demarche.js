// Démarche réaliste (soldats, Dropnauts et colons) : cycle de marche et de course calé sur la distance parcourue
// (pas de pied qui glisse), attaque du talon, poussée des orteils, genoux par cinématique inverse, bassin qui monte et
// descend, piétinement sur place quand on tourne, appuis pour le travail, l'accroupi, la position assise et à genoux.
// Repère du corps : x = avant, y = haut, z = côté droit ; origine au sol, entre les pieds. Longueurs en mètres.
export const JAMBE = { cuisse: 0.4, tibia: 0.38, cheville: 0.06, ecart: 0.1, hanche: 0.82 };
export const lerp = (a, b, t) => a + (b - a) * t;
export const doux = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const borne = (v, a, b) => (v < a ? a : v > b ? b : v);
const vers = (a, b, k) => a + (b - a) * Math.min(1, k);
const PI2 = Math.PI * 2;
const pied = () => ({ x: 0, y: JAMBE.cheville, z: 0, tangage: 0, lacet: 0, sol: 0, hx: 0, hy: 0, hz: 0, kx: 0, ky: 0, kz: 0 });

export function nouvelleDemarche(id = 0) {
  return { ph: ((id * 0.618) % 1), v: 0, av: 0, co: 0, m: 0, course: 0, tourne: 0, px: null, pz: null, lacet: 0,
    travail: 0, pose: 0, couche: 0, haut: JAMBE.hanche, hautLisse: null, dy: 0, torsion: 0, penche: 0, roulis: 0, p: [pied(), pied()], graine: (id * 1.618) % 6.28 };
}

// Vitesse et phase à partir du vrai déplacement de l'unité
export function avancer(G, u, dt, ech) {
  const x = u.pos.x, z = u.pos.z, yaw = u.yaw || 0;
  if (G.px === null) { G.px = x; G.pz = z; G.lacet = yaw; }
  if (dt <= 0) return;
  let vx = (x - G.px) / dt / ech, vz = (z - G.pz) / dt / ech; G.px = x; G.pz = z;
  if (vx * vx + vz * vz > 150) vx = vz = 0;                       // téléporté (embarquement, chargement)
  const s = Math.sin(yaw), c = Math.cos(yaw);
  G.av = vers(G.av, vx * s + vz * c, dt * 9); G.co = vers(G.co, -(vx * c - vz * s), dt * 9);
  const v = G.v = Math.hypot(G.av, G.co);
  let dl = yaw - G.lacet; dl = Math.atan2(Math.sin(dl), Math.cos(dl)); G.lacet = yaw;
  const rot = Math.min(6, Math.abs(dl) / dt);
  G.m = vers(G.m, doux((v - 0.08) / 0.4), dt * 10);
  G.course = vers(G.course, doux((v - 1.9) / 1.1), dt * 6);
  G.tourne = vers(G.tourne, v < 0.35 && rot > 0.5 ? Math.min(1, rot / 2) : 0, dt * 7);
  G.L = v < 1.8 ? 0.62 + 0.45 * v : 1.43 + 0.53 * (v - 1.8);     // longueur d'un cycle (deux pas)
  G.ph = (G.ph + (v * dt) / G.L + G.tourne * rot * 0.22 * dt) % 1;
}

// Un pied dans le cycle : p = 0 pose du talon, p = appui départ des orteils, 1 = nouvelle pose
function cycle(p, A, appui, course, o) {
  let x, y = 0, a;
  if (p < appui) {
    const t = p / appui; x = A * (1 - 2 * t);
    a = lerp(0.32, 0.05, course) * (1 - doux(t / 0.16)) - lerp(0.75, 0.95, course) * doux((t - 0.58) / 0.42);
  } else {
    const t = (p - appui) / (1 - appui), e = doux(t); x = -A + 2 * A * e;
    y = lerp(0.055, 0.24, course) * Math.sin(Math.PI * Math.pow(t, 0.75));
    a = lerp(-lerp(0.75, 0.95, course), lerp(0.32, 0.05, course), doux(t * 1.15));
  }
  // talon levé : la cheville tourne autour de l'avant du pied, qui reste au sol
  if (a < 0) { const l = -a, B = 0.13, H = JAMBE.cheville; x += B - (B * Math.cos(l) - H * Math.sin(l)); y += B * Math.sin(l) + H * Math.cos(l) - H; }
  o.x = x; o.y = y; o.a = a;
}
const T0 = { x: 0, y: 0, a: 0 };

// Genou à partir de la hanche et de la cheville (plié vers l'avant et légèrement vers l'extérieur)
export function resoudre(l1, l2, hx, hy, hz, ax, ay, az, px, py, pz, o) {
  let dx = ax - hx, dy = ay - hy, dz = az - hz, d = Math.hypot(dx, dy, dz) || 1e-6;
  const dd = borne(d, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002); dx /= d; dy /= d; dz /= d;
  const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const k = px * dx + py * dy + pz * dz; let qx = px - k * dx, qy = py - k * dy, qz = pz - k * dz, q = Math.hypot(qx, qy, qz);
  if (q < 1e-4) { qx = -dy; qy = dx; qz = 0; q = Math.hypot(qx, qy) || 1; }
  o.kx = hx + a * dx + (h * qx) / q; o.ky = hy + a * dy + (h * qy) / q; o.kz = hz + a * dz + (h * qz) / q;
  o.x = hx + dx * dd; o.y = hy + dy * dd; o.z = hz + dz * dd;
}

const ASSIS = new Set(["eat", "sit", "swing", "warm", "watch", "gunSit"]);
const CIBLE = [pied(), pied()];

// Pose complète des jambes. b = corps du jeu ; sol = hauteur du sol dans le repère du corps ;
// terrain(x, z) = hauteur du sol sous un point du repère du corps (null sur terrain plat).
export function poserJambes(G, u, b, dt, temps, sol, terrain = null) {
  const an = u.anim || {}, actW = an.actW || 0, rx = u.mesh.rotation.x;
  const m = G.m, course = G.course, appui = lerp(0.62, 0.37, course), A = (G.L || 0.62) * appui * 0.5;
  const couche = u.dead || u.downed || u.carriedBy || u.mounted || (u.prone || 0) > 0.25 || Math.abs(rx) > 0.35 || (an.vault || 0) > 0.05;
  const kk = dt > 0 ? dt : 0.016;
  G.couche = vers(G.couche, couche ? 1 : 0, kk * (u.dead || u.downed ? 14 : 7));
  G.travail = vers(G.travail, u.toolSwing != null && m < 0.3 ? 1 : 0, kk * 6);
  const pose = !couche && u.toolSwing == null && actW > 0.3 && m < 0.5; G.pose = vers(G.pose, pose ? 1 : 0, kk * 6);
  // hauteur voulue du bassin : celle du jeu (accroupi, couvert…) sans son balancement de marche
  const bobJeu = u._pMv === false || m < 0.02 ? 0 : Math.abs(Math.cos(u.walkT || 0)) * (0.04 + 0.03 * (an.sprint || 0)) * m;
  const jeu = Math.min(JAMBE.hanche, b.upper.position.y - bobJeu), baisse = JAMBE.hanche - jeu;
  const av = G.v > 0.05 ? G.av / G.v : 1, co = G.v > 0.05 ? G.co / G.v : 0;
  const swing = u.toolSwing != null ? Math.sin(u.toolSwing * 8.2) : 0;
  const acc = doux(baisse / 0.25);
  for (let i = 0; i < 2; i++) {
    const cote = i ? -1 : 1, ph = (G.ph + (i ? 0.5 : 0)) % 1, f = CIBLE[i];
    // debout : appui légèrement décalé, pointes ouvertes ; accroupi : un pied devant ; au travail : jambes écartées
    let x = (i ? 0.045 : -0.03) + acc * (i ? 0.17 : -0.17) + G.travail * (i ? 0.16 : -0.17), z = cote * (0.105 + 0.03 * acc + 0.055 * G.travail), y = 0, a = acc * (i ? 0 : -0.55), lac = cote * 0.16;
    if (acc > 0.01 && !i) y += 0.09 * acc;
    if (G.travail > 0.01 && !i) { const l = 0.18 * G.travail * (0.5 + 0.5 * swing); a -= l; y += 0.13 * Math.sin(l); }
    if (G.tourne > 0.02) y += 0.055 * G.tourne * Math.max(0, Math.sin(ph * PI2));
    if (m > 0.002) {
      cycle(ph, A, appui, course, T0);
      const zz = cote * lerp(0.075, 0.05, course);
      x = lerp(x, T0.x * av, m); z = lerp(z, zz + T0.x * co, m); y = lerp(y, T0.y, m); a = lerp(a, T0.a * Math.max(0.25, Math.abs(av)) * (av < -0.2 ? 0.5 : 1), m); lac = lerp(lac, cote * 0.07, m);
    }
    let s = sol;
    if (terrain && !couche) {                                       // pente : chaque pied trouve son propre sol et s'incline avec lui
      s = terrain(x, z, sol); const p = Math.atan2(terrain(x + 0.13, z, s) - terrain(x - 0.11, z, s), 0.24);
      a += borne(p, -0.55, 0.55) * (1 - doux(y / 0.12));
    }
    f.sol = s; f.x = x; f.y = s + JAMBE.cheville + y; f.z = z; f.tangage = a; f.lacet = lac;
  }
  // bassin : la jambe d'appui le porte (pendule), petit rebond en course, flexion au travail
  let h = JAMBE.hanche - 0.008 * (1 - m) - lerp(0, 0.045, course) * m; const Lm = JAMBE.cuisse + JAMBE.tibia - 0.006;
  for (let i = 0; i < 2; i++) { const f = CIBLE[i], ph = (G.ph + (i ? 0.5 : 0)) % 1;
    if (m > 0.1 && ph >= appui) continue;
    const r = Lm * Lm - f.x * f.x - (f.z - (i ? -1 : 1) * JAMBE.ecart) ** 2; h = Math.min(h, f.y - sol + Math.sqrt(Math.max(0.05, r))); }
  h -= 0.034 * course * m * Math.cos(2 * PI2 * (G.ph - appui / 2));
  h -= baisse + G.travail * (0.07 + 0.045 * swing);
  G.hautLisse = G.hautLisse === null ? h : vers(G.hautLisse, h, kk * 22);
  // assis, à genoux… : le jeu place le bassin, on pose les pieds au sol
  const hAct = b.upper.position.y; let H = lerp(G.hautLisse, hAct, Math.max(G.pose, G.couche)); G.haut = H;
  const co1 = Math.cos(PI2 * G.ph), balance = 0.014 * m * (1 - course * 0.5) * Math.sin(PI2 * G.ph) + 0;
  const vrille = 0.13 * m * co1;                                    // le bassin suit la jambe qui avance
  for (let i = 0; i < 2; i++) {
    const cote = i ? -1 : 1, f = CIBLE[i], leg = i ? b.legR : b.legL, th = -leg.rotation.x, rz = leg.rotation.z;
    const hz = cote * JAMBE.ecart * Math.cos(vrille) + balance, hx = cote * JAMBE.ecart * Math.sin(vrille), hy = H;
    if (G.pose > 0.01) {
      // cuisse donnée par le jeu, tibia vers le sol
      const s0 = f.sol + JAMBE.cheville, kx = JAMBE.cuisse * Math.sin(th), ky = H - JAMBE.cuisse * Math.cos(th); let ax, ay = s0, at = 0;
      if (Math.abs(th) < 0.5 && H - f.sol > 0.66) ax = 0.76 * Math.sin(th);
      else { const dy = ky - s0; if (dy >= JAMBE.tibia) { ax = kx; ay = ky - JAMBE.tibia; } else { const e = Math.sqrt(Math.max(0, JAMBE.tibia ** 2 - dy * dy)), as = ASSIS.has(an.act); ax = as ? kx + e * 0.95 : kx - e; if (!as) at = -1.1 * doux(e / 0.3); } }
      const w = G.pose; f.x = lerp(f.x, ax, w); f.y = lerp(f.y, ay, w); f.z = lerp(f.z, cote * 0.11, w); f.tangage = lerp(f.tangage, at, w);
    }
    if (G.couche > 0.01) {
      // couché, à terre, porté : la jambe suit celle du jeu avec un genou souple
      const mort = u.dead || u.downed, l = 0.78 * (mort ? (i ? 0.9 : 0.975) : i ? 0.965 : 0.985), w = G.couche;
      f.x = lerp(f.x, l * Math.cos(rz) * Math.sin(th), w); f.y = lerp(f.y, H - l * Math.cos(rz) * Math.cos(th), w); f.z = lerp(f.z, cote * JAMBE.ecart - l * Math.sin(rz), w);
      f.tangage = lerp(f.tangage, th - (Math.abs(rx) > 0.8 ? 1.0 : 0.1), w); f.lacet = lerp(f.lacet, cote * 0.5, w);
    }
    const o = G.p[i]; o.hx = hx; o.hy = hy; o.hz = hz;
    resoudre(JAMBE.cuisse, JAMBE.tibia, hx, hy, hz, f.x, f.y, f.z, 1, 0.05, cote * (0.1 + 0.12 * G.travail + 0.1 * acc), o);
    o.tangage = f.tangage; o.lacet = f.lacet;
  }
  // buste : contre-rotation des épaules, léger roulis, élan à la pioche
  const calme = (1 - G.couche) * (1 - G.pose), vise = an.aim || 0;
  G.dy = (H - b.upper.position.y) * calme;
  G.torsion = calme * (m * lerp(0.1, 0.15, course) * co1 * (1 - 0.8 * vise) + G.travail * 0.2 * swing);
  G.roulis = calme * m * 0.028 * Math.sin(PI2 * G.ph) * (1 - 0.6 * vise);
  G.penche = calme * (m * (0.03 * course + 0.015 * Math.cos(2 * PI2 * G.ph)) + G.travail * 0.1);
  G.lateral = balance * calme;
  G.temps = temps;
}
