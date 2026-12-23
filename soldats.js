// Soldats réalistes — Dropnauts
// Soldats et Dropnauts : corps articulé complet. Colons et civils : leur corps, leurs vêtements et leurs outils restent
// ceux du jeu, avec des jambes articulées (genoux, pieds) et une vraie démarche.
// Le comportement (déplacements, tirs, collisions) reste celui du jeu.
import { geometries, geometrie, geometriesColon, squelette, poserHaut, PALETTE, DIM } from "./soldat.js?v=1.4.0";
import { nouvelleDemarche, avancer, poserJambes, resoudre, doux, lerp } from "./demarche.js?v=1.4.0";
import { UNIFORMES, fiche, idTenue, TAILLE, motif, paletteDe, densite, tenueDe, pieceTenue, morceauxTenue } from "./tenues.js?v=1.4.0";
import { poidsPort, deplacement } from "./port.js?v=1.4.0";
import { installer } from "./vestiaire.js?v=1.4.0";
import { mat, mul, segment, elan, TOURNE } from "./membres.js?v=1.4.0";

const VERSION = "1.4.0";
const REGLAGES = { filets: 8, soldats: 48, colons: 160, garde: 2.5 };
const PALETTE_ENNEMI = { ...PALETTE, treillis: 0x4a4a44, treillisSombre: 0x37372f, gilet: 0x2e2e2a, poche: 0x3a3a34, casque: 0x34342e, sangle: 0x26241f, gants: 0x1f1e1b };

export default function setup(api) {
  const etat = (window.__soldatsRealistes = { version: VERSION, actifs: 0, colons: 0, prises: 0, erreurs: [], pret: false, actif: true, tenues: {} });
  const noter = (err) => { if (etat.erreurs.length < 20) etat.erreurs.push(String(err?.stack || err).slice(0, 300)); };
  let C = null, scene = null, lots = null, image = 0, tJeu = null, dt = 0, tReel = 0;
  const suivis = new Map();   // unité → suivi
  const materiaux = new Map();
  etat.suivis = suivis;

  // ------------------------------------------------------------ accès au moteur du jeu
  // Le jeu dessine à part les bras (ArmRig) et les armes en main (HandWeapons), en plus du corps.
  function trouverBras(g) {
    const s = window.__sys; let r = s?.combat?.arms || s?.get?.("combat")?.arms;
    if (!r?.poseOne) for (const u of g.units || []) { const p = u?._bp?.pool?.rig; if (p?.poseOne) { r = p; break; } }
    return r?.poseOne && r.im && r.fm ? r : null;
  }
  function preparer(g, bras) {
    if (C && C.bras === bras && scene === g.scene) return true;
    const u = (g.units || []).find((x) => x?.body?.upper && x.body.legL && !x.isVehicle);
    if (!u) return false;
    lacherTout(); viderLots(); scene = g.scene;
    const geo = bras.im.geometry;
    C = { bras, Group: u.body.upper.constructor, Lot: bras.im.constructor, Geometry: Object.getPrototypeOf(geo.constructor.prototype)?.isBufferGeometry ? Object.getPrototypeOf(geo.constructor) : geo.constructor, Attribute: geo.attributes.position.constructor, materiau: bras.im.material };
    lots = {};
    brancherBras(bras);
    etat.pret = true;
    return true;
  }
  function brancherBras(bras) {
    if (bras.__soldats) return;
    bras.__soldats = true;
    const orig = bras.poseOne;
    bras.poseOne = function (u, n) {
      const r = suivis.get(u);
      if (!r || r.body !== u.body) return orig.call(this, u, n);
      try { calculer(u, r); } catch (err) { noter(err); return orig.call(this, u, n); }
      mul(n, r.elan, r.haut);
      const n0 = this.n; orig.call(this, u, r.haut);
      if (!r.colon) { this.n = n0; return; }              // nos bras remplacent ceux du jeu
      try { brasColon(this, u, r, n0); } catch (err) { noter(err); }
    };
    const armes = bras.hands;
    if (armes?.poseOne && !armes.__soldats) {
      armes.__soldats = true; const oa = armes.poseOne;
      armes.poseOne = function (u, n, t) {
        const r = suivis.get(u);
        if (!r || r.body !== u.body) return oa.call(this, u, n, t);
        try { calculer(u, r); } catch (err) { noter(err); return oa.call(this, u, n, t); }
        if (u.toolSwing != null && u._toolG?.visible) {        // à la pioche : pas de fusil en plus de l'outil
          const avant = []; for (const k of this.kinds.values()) avant.push([k, k.n, k.nu]);
          oa.call(this, u, mul(n, r.elan, r.arme), t);
          for (const k of this.kinds.values()) { const x = avant.find((q) => q[0] === k); k.n = x ? x[1] : 0; k.nu = x ? x[2] : 0; }
          return;
        }
        mul(n, r.elan, r.arme);                                // l'arme suit le buste
        const q = r.colon ? null : deplacement(u, r, r.depl); if (q) mul(r.arme, q, r.arme2);
        return oa.call(this, u, q ? r.arme2 : r.arme, t);
      };
    }
  }

  // ------------------------------------------------------------ dessin par lots (un seul appel de dessin par forme)
  function lot(nom, geo, cap, couleurs, materiau = C.materiau) {
    const m = new C.Lot(geo, materiau, cap); m.name = "soldats:" + nom; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; m.visible = false; m.userData.noInstance = true;
    m.raycast = () => {}; if (couleurs) { m.instanceColor = new C.bras.im.instanceColor.constructor(new Float32Array(cap * 3), 3); }
    scene.add(m); return { m, n: 0, cap };
  }
  // tissu camouflé d'un uniforme : même matière que le jeu, avec l'image du motif
  // la classe d'image du jeu est reprise sur une image de données existante (corps dessinés par lots, squelettes…)
  function classeImage() {
    for (const u of window.__game?.units || []) { const b = u?._bp?.pool?.bm; if (b) for (const k in b) if (b[k]?._matricesTexture) return b[k]._matricesTexture.constructor; }
    let T = null; scene.traverse((o) => { T ||= o._matricesTexture?.constructor || o._colorsTexture?.constructor || o.skeleton?.boneTexture?.constructor || null; });
    return T;
  }
  function materiauDe(uni) {
    const U = fiche(uni); if (!U?.motif) return C.materiau; if (!C.Texture && !(C.Texture = classeImage())) return C.materiau;
    let m = materiaux.get(U.motif);
    if (!m) {
      const t = new C.Texture(motif(U.motif), TAILLE, TAILLE); t.colorSpace = "srgb"; t.magFilter = 1006; t.minFilter = 1008; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
      m = C.materiau.clone(); m.map = t; materiaux.set(U.motif, m);
    }
    return m;
  }
  const famille = (r) => (r.cle === "ennemi" ? "ennemi" : idTenue(r.tenue) + (r.loin && UNIFORMES[r.tenue.uniforme].dense ? "~" : ""));
  const palette = (f) => (f === "ennemi" ? PALETTE_ENNEMI : paletteDe(PALETTE, fiche(f)));
  function lotsDe(nom) {
    if (lots[nom]) return lots[nom];
    const cle = nom.replace("~", ""), fin = nom === cle ? 1 : 0.4, avec = (f) => { densite(fin); try { return f(); } finally { densite(1); } };
    const o = {}, soldat = cle !== "colon", camo = soldat && cle !== "ennemi" && materiauDe(cle) !== C.materiau, cap = soldat ? REGLAGES.soldats : REGLAGES.colons;
    const P = soldat && palette(cle); if (soldat && !camo) for (const k in P) if (P[k] === "M") P[k] = PALETTE[k];
    const g = soldat ? avec(() => geometries(C, P, camo, cle === "ennemi" ? null : fiche(cle))) : geometriesColon(C);
    for (const k of Object.keys(g)) o[k] = lot(nom + ":" + k, g[k], k === "torse" || k === "tete" ? cap : cap * 2, !soldat, camo ? materiauDe(cle) : C.materiau);
    // pièces d'équipement : fabriquées seulement quand quelqu'un les porte
    if (soldat) Object.defineProperty(o, "piece", { value: (k) => o[k] || (o[k] = lot(nom + ":" + k, avec(() => geometrie(C, pieceTenue(k, P, cle === "ennemi" ? UNIFORMES.dropnauts : fiche(cle)), camo)), k.startsWith("epaules") ? cap * 2 : cap, false, camo ? materiauDe(cle) : C.materiau)) });
    return (lots[nom] = o);
  }
  function viderLots() { if (lots) for (const k in lots) for (const j in lots[k] || {}) { const l = lots[k][j]; l.m.parent?.remove(l.m); l.m.geometry.dispose(); l.m.dispose?.(); } for (const m of materiaux.values()) { m.map?.dispose(); m.dispose(); } materiaux.clear(); lots = null; }
  function ecrire(l, m, coul) {
    if (l.n >= l.cap) return; l.m.instanceMatrix.array.set(m, l.n * 16);
    if (coul) l.m.instanceColor.array.set(coul, l.n * 3); l.n++;
  }

  // ------------------------------------------------------------ choix des personnes à animer
  const homme = (u) => u && u.body?.legL && u.body.upper && u.mesh?.parent && !u.isVehicle && !u.isDrone && !u._zm && !u._zTenueMesh && !u.pooled && !u.charred;
  const estColon = (u) => !!(u.civilian || u.colonist || u.role === "civilian");
  function choisir(g, cam) {
    const now = tReel, sol = [], col = [], v = choisir.v || (choisir.v = cam.position.clone());
    const vues = new Set();
    for (const liste of [g.units, g.corpses]) for (const u of liste || []) {
      if (vues.has(u) || !homme(u)) continue; vues.add(u);
      const r = suivis.get(u), c = estColon(u);
      if (c ? u.dead || u.downed || !u.alive || u.body.robe : u.weapon === "unarmed" || u.body.armsBaked) continue;
      if (!u.mesh.visible && !r) continue;
      v.copy(u.mesh.position).project(cam);
      const marge = r ? 1.6 : 1.25; if (v.z > 1 || Math.abs(v.x) > marge || Math.abs(v.y) > marge) continue;
      (c ? col : sol).push([u.mesh.position.distanceToSquared(cam.position) * (r ? 0.75 : 1), u]);
    }
    const tri = (a, b) => a[0] - b[0];
    for (const [l, max, c] of [[sol, REGLAGES.soldats, false], [col, REGLAGES.colons, true]]) {
      if (l.length > max) l.sort(tri);
      for (let i = 0; i < l.length; i++) {
        const u = l[i][1]; let r = suivis.get(u);
        if (i >= max) { if (r) r.vu = -1e9; continue; }
        if (!r) try { r = prendre(u, c); } catch (err) { noter(err); continue; }
        r.vu = now; r.d2 = l[i][0];
      }
    }
    // tenues très détaillées : version complète pour les plus proches de la caméra seulement
    const F = []; for (const r of suivis.values()) if (r.tenue && UNIFORMES[r.tenue.uniforme].dense) F.push(r);
    if (F.length > REGLAGES.filets) F.sort((a, b) => a.d2 - b.d2); F.forEach((r, i) => { r.loin = i >= REGLAGES.filets; });
    // on ne relâche quelqu'un qu'après un vrai délai : une absence d'une image ne doit jamais faire réapparaître l'ancien modèle
    for (const [u, r] of suivis) if (!vues.has(u) || now - r.vu > REGLAGES.garde || (r.colon && (u.dead || u.downed))) lacher(u, r);
    etat.colons = [...suivis.values()].filter((r) => r.colon).length; etat.actifs = suivis.size - etat.colons;
  }
  function prendre(u, colon) {
    const r = { body: u.body, colon, G: nouvelleDemarche(u.id || 0), image: -1, vu: tReel, elan: mat(), haut: mat(), arme: mat(), arme2: mat(), depl: mat(), port: 0, corps: mat(), mort: 0, mains: [[0, 0, 0], [0, 0, 0]], cle: u.side === "hostile" ? "ennemi" : "ami" };
    if (colon) r.couleurs = couleursJambe(u); else { Object.assign(r, squelette(C)); habiller(u, r); }
    elan(0, 0, 0, 0, 0, r.elan); suivis.set(u, r); etat.prises++; masquer(u, r); return r;
  }
  function habiller(u, r) { r.role = u.role; r.tenue = tenueDe(u, etat.tenues); r.equipement = morceauxTenue(r.tenue).map(([k, os]) => [k, r.os[os]]); }
  etat.rhabiller = () => { for (const [u, r] of suivis) if (!r.colon) habiller(u, r); };
  function masquer(u, r) {
    if (!r.colon && r.role !== u.role) habiller(u, r);
    // le corps peut être refabriqué par le jeu (changement de tenue) : on reprend aussitôt le nouveau
    if (r.body !== u.body) { r.body = u.body; if (r.colon) r.couleurs = couleursJambe(u); }
    for (const l of morceauxJeu(r.body, r.colon)) if (l.visible) l.visible = false;
  }
  // les pièces du corps du jeu (jambes, buste), sans les outils ou caisses que le jeu y accroche
  function morceauxJeu(b, jambesSeules) {
    if (b.pool?.leaves) return b.pool.leaves.filter((l) => !jambesSeules || l.k !== "upper").map((l) => l.m);
    return [b.legL, b.legR, ...(jambesSeules ? [] : [b.upper])].flatMap((g) => g.children.filter((m) => m.isMesh));
  }
  // outils, caisses… accrochés au buste par le jeu : ils suivent aussi l'élan du buste
  function accessoires(r) {
    const b = r.body, n = b.upper.children.length; if (n <= (b.pool?.nUp ?? 2)) return;
    const corps = b.pool?.leaves ? b.pool.leaves.map((l) => l.m) : b.upper.children.filter((m) => m.isMesh);
    for (const c of b.upper.children) {
      if (corps.includes(c) || !c.visible) continue;
      c.updateMatrix(); mul(r.haut, c.matrix.elements, c.matrixWorld.elements);
      for (const e of c.children) e.updateMatrixWorld(true);
    }
  }
  function lacher(u, r) {
    suivis.delete(u); const b = r.body;
    try { for (const m of morceauxJeu(b, r.colon)) m.visible = true; if (u._bp && typeof u._bp === "object") u._bp.wOk = false; } catch (err) { noter(err); }
  }
  function lacherTout() { for (const [u, r] of [...suivis]) lacher(u, r); }
  // couleurs du pantalon, du bas de jambe et des chaussures, lues sur la jambe du jeu
  const parPalette = new Map();
  function couleursJambe(u) {
    const f = u.body.pool?.leaves?.find((l) => l.k === "legL"), p = f?.pal?.c, g = f?.g; if (!p || !g?.attributes?.aSlot) return null;
    const deja = parPalette.get(f.pal); if (deja?.g === g) return deja.c;
    const pos = g.attributes.position, sl = g.attributes.aSlot, bandes = [[-0.4, -0.1], [-0.66, -0.42], [-0.83, -0.74]];
    const c = bandes.map(([a, b]) => { const n = new Map(); for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y >= a && y <= b) { const s = Math.round(sl.getX(i)); n.set(s, (n.get(s) || 0) + 1); } } let k = 0, max = -1; for (const [s, q] of n) if (q > max) { max = q; k = s; } return Float32Array.from([p[k * 4], p[k * 4 + 1], p[k * 4 + 2]]); });
    parPalette.set(f.pal, { g, c }); return c;
  }

  // ------------------------------------------------------------ calcul d'une personne (une fois par image)
  function calculer(u, r) {
    if (r.image === image) return; r.image = image;
    const ech = u.mesh.scale.y || 1, G = r.G; avancer(G, u, dt, ech);
    const mort = u.dead || u.downed; r.mort = mort ? Math.min(1, r.mort + dt / 1.4) : 0;
    const sol = u.dead || u.downed || Math.abs(u.mesh.rotation.x) > 0.35 ? 0 : Math.max(-0.7, Math.min(0.1, ((u.gy || 0) - u.mesh.position.y) / ech));
    poserJambes(G, u, r.body, dt, tJeu || 0, sol, terrainSous(u, ech));
    if (!r.colon) poidsPort(u, r, dt, tJeu || 0);
    elan(G.dy, -G.lateral, G.torsion, G.penche, G.roulis, r.elan);
  }

  // hauteur du terrain sous un point du repère du corps ; un écart brusque (marche, mur, toit) est ignoré
  function terrainSous(u, ech) {
    const g = window.__game; if (!(g?.L?.relief || g?.layout?.relief) || typeof g.groundY !== "function") return null;
    const p = u.mesh.position, c = Math.cos(u.mesh.rotation.y) * ech, s = Math.sin(u.mesh.rotation.y) * ech;
    return (x, z, base) => { const h = ((g.groundY(p.x + x * s - z * c, p.z + x * c + z * s) || 0) - p.y) / ech; return Math.abs(h - base) < 0.34 ? h : base; };
  }
  // outil tenu à deux mains (pioche) : positions des mains sur le manche, dans le repère du buste
  function manche(u, k) {
    const t = u._toolG; if (u.toolSwing == null || !t || t.parent !== u.body.upper) return null;
    const rx = t.rotation.x, y = k ? 0.05 : 0.24, p = t.position; return [p.x, p.y + y * Math.cos(rx), p.z + y * Math.sin(rx)];
  }
  // bras des colons : balancés à l'opposé des jambes quand ils marchent les mains libres
  const S = { x: 0, y: 0, z: 0, kx: 0, ky: 0, kz: 0 }, M1 = mat();
  function brasColon(bras, u, r, n0) {
    const an = u.anim, al = an?.al; if (!al || bras.n - n0 !== 2) return;
    const G = r.G, outil = manche(u, 0);
    const libre = !(u.carrying || u.crate || u._dutyCrate || u.toolSwing != null || u.target || u.carriedBy || (an.ikD || 0) > 0.05 || (an.ikS || 0) > 0.05 || u.disarm > (tJeu || 0) || u.dead || u.downed);
    r.libre = (r.libre || 0) + ((libre ? 1 : 0) - (r.libre || 0)) * Math.min(1, dt * 6);
    const w = r.libre * G.m * (1 - (an.actW || 0)) * (1 - G.couche); if (w < 0.01 && !outil) return;
    const im = bras.im.instanceMatrix.array, fm = bras.fm.instanceMatrix.array;
    const amp = lerp(Math.min(0.42, 0.14 + 0.2 * G.v), 0.62, G.course), pli = lerp(0.24, 1.4, G.course);
    for (let i = 0; i < 2; i++) {
      const a = al[i * 2], f = al[i * 2 + 1], sx = a[12], sy = a[13], sz = a[14], l1 = Math.hypot(f[12] - sx, f[13] - sy, f[14] - sz);
      let ux, uy, uz, vx, vy, vz; const cote = i ? 1 : -1;
      if (outil) {
        const h = manche(u, i); resoudre(l1, l1 + 0.03, sx, sy, sz, h[0], h[1], h[2], cote * 0.7, -1, -0.4, S);
        ux = (S.kx - sx) / l1; uy = (S.ky - sy) / l1; uz = (S.kz - sz) / l1; vx = S.x - S.kx; vy = S.y - S.ky; vz = S.z - S.kz;
      } else {
        const b = -amp * Math.cos(6.2832 * (G.ph + (i ? 0.5 : 0)) - 0.25), av = Math.max(0, b) * 0.9, t = b - 0.1 * G.course - 0.04, q = t + pli + av * 0.5;
        ux = cote * 0.13; uy = -Math.cos(t); uz = Math.sin(t); vx = cote * lerp(0.03, -0.28, G.course); vy = -Math.cos(q); vz = Math.sin(q);
        const gx = -a[4], gy = -a[5], gz = -a[6]; ux = lerp(gx, ux, w); uy = lerp(gy, uy, w); uz = lerp(gz, uz, w); vx = lerp(-f[4], vx, w); vy = lerp(-f[5], vy, w); vz = lerp(-f[6], vz, w);
      }
      let n = Math.hypot(ux, uy, uz) || 1; ux /= n; uy /= n; uz /= n; n = Math.hypot(vx, vy, vz) || 1; vx /= n; vy /= n; vz /= n;
      mul(r.haut, segment(ux, uy, uz, sx, sy, sz, M1), im, (n0 + i) * 16);
      mul(r.haut, segment(vx, vy, vz, sx + ux * l1, sy + uy * l1, sz + uz * l1, M1), fm, (n0 + i) * 16);
    }
  }

  // ------------------------------------------------------------ dessin d'une personne
  const M2 = mat(), M3 = mat();
  function jambes(u, r, W, L, coul) {
    mul(W, TOURNE, r.corps);
    for (let i = 0; i < 2; i++) {
      const p = r.G.p[i]; let x = p.kx - p.hx, y = p.ky - p.hy, z = p.kz - p.hz, n = Math.hypot(x, y, z) || 1;
      ecrire(L.cuisse, mul(r.corps, segment(x / n, y / n, z / n, p.hx, p.hy, p.hz, M2), M3), coul?.[0]);
      x = p.x - p.kx; y = p.y - p.ky; z = p.z - p.kz; n = Math.hypot(x, y, z) || 1;
      ecrire(L.tibia, mul(r.corps, segment(x / n, y / n, z / n, p.kx, p.ky, p.kz, M2), M3), coul?.[1]);
      const ct = Math.cos(p.tangage), st = Math.sin(p.tangage), cl = Math.cos(-p.lacet), sl = Math.sin(-p.lacet);
      M2[0] = cl * ct; M2[1] = st; M2[2] = -sl * ct; M2[3] = 0; M2[4] = -cl * st; M2[5] = ct; M2[6] = sl * st; M2[7] = 0; M2[8] = sl; M2[9] = 0; M2[10] = cl; M2[11] = 0; M2[12] = p.x; M2[13] = p.y; M2[14] = p.z; M2[15] = 1;
      ecrire(L.pied, mul(r.corps, M2, M3), coul?.[2]);
    }
  }
  function dessiner(u, r) {
    const z = u._bp && typeof u._bp === "object" && !u._bp.gone ? u._bp : null;
    if (!u.mesh.parent || r.cache || (z && u._vOff)) return;
    let W, H;
    if (z) { W = z.W[0]; H = z.W[3]; } else { u.body.upper.updateWorldMatrix(true, false); W = u.mesh.matrixWorld.elements; H = u.body.upper.matrixWorld.elements; }
    calculer(u, r); mul(H, r.elan, r.haut); accessoires(r);
    if (r.colon) {
      jambes(u, r, W, lotsDe("colon"), r.couleurs || BLANC);
      if (z) z.P.leaves.forEach((k, i) => {         // le buste dessiné par le jeu suit la démarche
        if (k.k !== "upper") return; const tex = z.pool.bm[k.bm]._matricesTexture; if (!tex) return;
        mul(r.haut, k.ident ? IDENT : k.lm, tex.image.data, z.ids[i] * 16); tex.needsUpdate = true;
      });
      return;
    }
    const L = lotsDe(famille(r)); jambes(u, r, W, L);
    const al = u.anim?.al, m = r.mains, lg = 0.27;
    const q = deplacement(u, r, r.depl);
    for (let i = 0; i < 2; i++) {
      const h = manche(u, i); let x, y, zz;
      if (h) [x, y, zz] = h; else if (al) { const f = al[i * 2 + 1]; x = f[12] - f[4] * lg; y = f[13] - f[5] * lg; zz = f[14] - f[6] * lg; } else { x = i ? 0.2 : -0.2; y = 0; zz = 0.1; }
      if (q && !h) { const a = x, b = y, c = zz; x = q[0] * a + q[4] * b + q[8] * c + q[12]; y = q[1] * a + q[5] * b + q[9] * c + q[13]; zz = q[2] * a + q[6] * b + q[10] * c + q[14]; }
      m[i][0] = zz; m[i][1] = y; m[i][2] = -x;
    }
    const calme = (u.anim?.idle || 0) * (1 - (u.anim?.aim || 0));
    poserHaut(r.os, m, { chute: r.mort, coteChute: (u.id || 0) & 1 ? 1 : -1, regard: -r.G.torsion * 0.8 + calme * 0.45 * Math.sin((tJeu || 0) * 0.35 + r.G.graine) * doux(Math.sin((tJeu || 0) * 0.23 + r.G.graine * 2) * 2), hoche: -r.G.penche * 0.6 });
    mul(r.haut, TOURNE, M3); r.os.racine.matrix.fromArray(M3); r.os.racine.updateMatrixWorld(true);
    for (const [k, g] of r.morceaux) ecrire(L[k], g.matrixWorld.elements);
    for (const [k, g] of r.equipement) ecrire(L.piece(k), g.matrixWorld.elements);
  }
  const IDENT = Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), BLANC = [[0.12, 0.12, 0.1], [0.12, 0.12, 0.1], [0.03, 0.03, 0.03]].map((c) => Float32Array.from(c));

  // ------------------------------------------------------------ avant et après le dessin des corps par le jeu
  function avant(camera) {
    const g = window.__game; if (!g?.scene || !camera) return false;
    const bras = trouverBras(g); if (!bras || !preparer(g, bras)) return false;
    if (!etat.actif) { if (suivis.size) { lacherTout(); return true; } return false; }
    if (g.pr?.camera && camera !== g.pr.camera) { return suivis.size > 0; }
    image++; const now = performance.now() / 1000; tReel = now;
    const t = typeof g.time === "number" ? g.time : now; dt = tJeu === null ? 0 : Math.max(0, Math.min(0.25, t - tJeu)); tJeu = t;
    if (now - (avant.t || 0) > 0.25) { avant.t = now; camera.updateMatrixWorld?.(); choisir(g, camera); }
    for (const [u, r] of suivis) { r.cache = !u.mesh.visible; masquer(u, r); }
    return true;
  }
  function apres() {
    if (!lots) return;
    for (const k in lots) for (const j in lots[k] || {}) lots[k][j].n = 0;
    for (const [u, r] of suivis) try { dessiner(u, r); } catch (err) { noter(err); }
    for (const k in lots) for (const j in lots[k] || {}) { const l = lots[k][j]; l.m.count = l.n; l.m.visible = l.n > 0; l.m.instanceMatrix.needsUpdate = true; if (l.m.instanceColor) l.m.instanceColor.needsUpdate = true; }
  }
  // Le jeu refait ses crochets de rendu à chaque carte : on se branche autour de celui qui dessine les corps, et on revérifie.
  function brancher() {
    const s = window.__game?.scene, h = s?.userData?.__hooks?.get?.("bodies");
    if (h && !h.__soldats) {
      h.__soldats = true; const orig = h.before;
      h.before = function (r, sc, cam, ...x) {
        let ok = false; const ici = sc === window.__game?.scene;
        if (ici) try { ok = avant(cam); } catch (err) { noter(err); }
        const v = orig?.call(this, r, sc, cam, ...x);
        if (ok) try { apres(); } catch (err) { noter(err); }
        return v;
      };
    }
  }
  brancher(); setInterval(() => { try { brancher(); } catch (err) { noter(err); } }, 500);
  installer(api, etat, { classes: () => C, materiau: (u) => materiauDe(u) }, noter);
  etat.retirerTout = lacherTout;
  return etat;
}
