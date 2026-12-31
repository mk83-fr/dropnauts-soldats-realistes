// Soldats réalistes — Dropnauts
// Soldats et Dropnauts : corps articulé complet. Colons et civils : leur corps, leurs vêtements et leurs outils restent
// ceux du jeu, avec des jambes articulées (genoux, pieds) et une vraie démarche.
// Le comportement (déplacements, tirs, collisions) reste celui du jeu.
import { geometrie, geometriesColon, squelette, poserHaut, cadre, PALETTE, DIM } from "./soldat.js?v=1.8.0";
import { nouvelleDemarche, avancer, poserJambes, resoudre, doux, lerp } from "./demarche.js?v=1.8.0";
import { UNIFORMES, fiche, idTenue, TAILLE, motif, paletteDe, tenueDe } from "./tenues.js?v=1.8.0";
import { poidsPort, deplacement, auDos } from "./port.js?v=1.8.0";
import { morceaux, fabriquer, estPeau, TEINTES, orienterMain, prise } from "./realiste.js?v=1.8.0";
import { installer } from "./vestiaire.js?v=1.8.0";
import { suivreGeste, placer, meler, matBuste, versLocal, matOutil, APLAT, poignet, tenue, TJ, TJI } from "./gestes.js?v=1.8.0";
import { OUTILS } from "./outils.js?v=1.8.0";
import { mat, mul, segment, elan, TOURNE } from "./membres.js?v=1.8.0";

const VERSION = "1.8.0";
// niveaux de détail : nombre de soldats au plus par niveau, et taille à l'écran (pixels par mètre) à partir de laquelle ils servent
const REGLAGES = { niveaux: [{ max: 6, pixels: 95 }, { max: 18, pixels: 42 }, { max: 48, pixels: 0 }], soldats: 48, colons: 160, garde: 2.5 };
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
      if (window.__civilsRealistes?.dessine?.(u)) return;   // civil dessiné en 3D par civils.js : pas les bras du jeu
      const r = suivis.get(u);
      if (!r || r.body !== u.body) return orig.call(this, u, n);
      try { calculer(u, r); if (r.geste?.P && !r.colon) situer(u, r); else mul(n, r.elan, r.haut); } catch (err) { noter(err); return orig.call(this, u, n); }
      const n0 = this.n; orig.call(this, u, r.haut);
      if (!r.colon) { this.n = n0; return; }              // nos bras remplacent ceux du jeu
      try { brasColon(this, u, r, n0); } catch (err) { noter(err); }
    };
    const armes = bras.hands;
    if (armes?.poseOne && !armes.__soldats) {
      armes.__soldats = true; const oa = armes.poseOne;
      armes.poseOne = function (u, n, t) {
        if (window.__civilsRealistes?.dessine?.(u)) return;
        const r = suivis.get(u);
        if (!r || r.body !== u.body) return oa.call(this, u, n, t);
        try { calculer(u, r); } catch (err) { noter(err); return oa.call(this, u, n, t); }
        if (u.toolSwing != null && u._toolG?.visible) {        // à la pioche : pas de fusil en plus de l'outil
          const avant = []; for (const k of this.kinds.values()) avant.push([k, k.n, k.nu]);
          oa.call(this, u, mul(n, r.elan, r.arme), t);
          for (const k of this.kinds.values()) { const x = avant.find((q) => q[0] === k); k.n = x ? x[1] : 0; k.nu = x ? x[2] : 0; }
          return;
        }
        if (r.geste?.P && !r.colon) {                          // les mains sont prises : l'arme passe dans le dos (ou sur la poitrine si le dos porte un blessé)
          const P = r.geste.P; if (P.couche && r.geste.k > 0.5) return; situer(u, r); const q = auDos(u, r.geste.k, P.nom === "porteur", !r.tenue?.sac || r.tenue.sac === "aucun" ? 0 : r.tenue.sac === "medecin" ? -0.375 : -0.33, r.depl);
          return oa.call(this, u, q ? mul(r.haut, q, r.arme2) : r.haut, t);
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
      const t = new C.Texture(motif(U.motif), TAILLE, TAILLE); t.colorSpace = "srgb"; t.wrapS = 1000; t.magFilter = 1006; t.minFilter = 1008; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
      m = C.materiau.clone(); m.map = t; materiaux.set(U.motif, m);
    }
    return m;
  }
  const famille = (r) => (r.cle === "ennemi" ? "ennemi" : idTenue(r.tenue));
  const palette = (f) => (f === "ennemi" ? PALETTE_ENNEMI : paletteDe(PALETTE, fiche(f)));
  // lot d'un morceau de soldat, fabriqué seulement quand quelqu'un le porte ; un lot par tenue, niveau de détail et morceau
  function lotSoldat(f, lod, cle) {
    const nom = f + "#" + lod, o = lots[nom] || (lots[nom] = { __proto__: null }); if (cle in o) return o[cle];
    const mt = f === "ennemi" ? C.materiau : materiauDe(f), camo = mt !== C.materiau, P = palette(f); if (!camo) for (const k in P) if (P[k] === "M") P[k] = PALETTE[k];
    const g = fabriquer(C, cle, lod, P, f === "ennemi" ? UNIFORMES.dropnauts : fiche(f), camo);
    return (o[cle] = g && lot(nom + ":" + cle, g, REGLAGES.niveaux[lod].max, estPeau(cle), mt));
  }
  // les morceaux que plus personne ne porte sont libérés au bout d'une minute
  function menage() { for (const k in lots) for (const j in k === "colon" ? {} : lots[k]) { const l = lots[k][j]; if (!l) continue; if (l.n) l.vu = tReel; else if (tReel - (l.vu || (l.vu = tReel)) > 60) { l.m.parent?.remove(l.m); l.m.geometry.dispose(); l.m.dispose?.(); delete lots[k][j]; } } }
  function lotsColon() {
    if (lots.colon) return lots.colon; const o = {}, g = geometriesColon(C);
    for (const k of Object.keys(g)) o[k] = lot("colon:" + k, g[k], REGLAGES.colons * 2, true);
    return (lots.colon = o);
  }
  function viderLots() { if (lots) for (const k in lots) for (const j in lots[k] || {}) { const l = lots[k][j]; if (!l) continue; l.m.parent?.remove(l.m); l.m.geometry.dispose(); l.m.dispose?.(); } for (const m of materiaux.values()) { m.map?.dispose(); m.dispose(); } materiaux.clear(); lots = null; }
  function ecrire(l, m, coul) {
    if (!l || l.n >= l.cap) return; l.m.instanceMatrix.array.set(m, l.n * 16);
    if (coul) l.m.instanceColor.array.set(coul, l.n * 3); l.n++;
  }

  // ------------------------------------------------------------ vue à la première personne (mod « Première personne »)
  // Elle dessine le monde avec sa propre caméra : c'est alors elle qui commande, pas celle du jeu.
  const premiere = () => { const f = window.__fpv; return f?.S?.on && f.S.k > 0 && f.cam ? f : null; };
  let vue1 = null;
  // relief ajouté par ce mod sous les pieds
  const bosse = (x, z) => { const l = vue1?.S.modern && vue1.land; if (!l || typeof l.bump !== "function") return 0; const b = l.bump(x, z); return b > 0.01 ? b : 0; };
  // un soldat caché (celui dont on prend la place, par exemple) ne doit pas être dessiné : à revoir à chaque dessin
  function cacher() { for (const [u, r] of suivis) { r.cache = !u.mesh.visible; masquer(u, r); } }

  // ------------------------------------------------------------ choix des personnes à animer
  const homme = (u) => u && u.body?.legL && u.body.upper && u.mesh?.parent && !u.isVehicle && !u.isDrone && !u._zm && !u._zTenueMesh && !u.pooled && !u.charred;
  // Soldat habillé par un autre mod (Droids, Droids+…) : le jeu ne met qu'une pièce par jambe ; s'il y en a d'autres, on lui laisse son apparence.
  const habilleAilleurs = (u) => {
    const b = u.body, l = b.pool?.leaves;
    for (const g of [b.legL, b.legR]) { let n = 0; for (const e of g.children) { if (l ? l.some((f) => f.m === e) : e.isMesh && ++n === 1) continue; let piece = false; e.traverse((o) => { if (o.isMesh || o.isSprite) piece = true; }); if (piece) return true; } }
    return false;
  };
  const estColon = (u) => !!(u.civilian || u.colonist || u.role === "civilian");
  function choisir(g, cam) {
    const now = tReel, sol = [], col = [], v = choisir.v || (choisir.v = cam.position.clone());
    const vues = new Set();
    for (const liste of [g.units, g.corpses]) for (const u of liste || []) {
      if (vues.has(u) || !homme(u)) continue; vues.add(u);
      const r = suivis.get(u), c = estColon(u);
      if (habilleAilleurs(u)) { if (r) lacher(u, r, true); continue; }
      if (c && window.__civilsRealistes?.actif) { if (r) lacher(u, r); continue; }   // colons dessinés par civils.js (modèles 3D)
      if (c ? u.dead || u.downed || !u.alive || u.body.robe : u.weapon === "unarmed" || u.body.armsBaked) continue;
      if (!u.mesh.visible && !r && vue1?.S.unit !== u) continue;
      v.copy(u.mesh.position).project(cam);
      const marge = r ? 1.6 : 1.25, hors = v.z > 1 || Math.abs(v.x) > marge || Math.abs(v.y) > marge, d2 = cam.isPerspectiveCamera ? u.mesh.position.distanceToSquared(cam.position) : v.x * v.x + v.y * v.y;
      // à la première personne on se retourne d'un coup : les proches restent prêts, même dans le dos
      const moi = vue1?.S.unit === u; if (hors && !moi && !(vue1 && d2 < 2000)) continue;
      (c ? col : sol).push([moi ? 0 : d2 * (r ? 0.75 : 1) * (hors ? 4 : 1), u]);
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
    // niveau de détail : d'après la taille des soldats à l'écran, puis les plus proches du centre de la vue d'abord
    const S = []; for (const r of suivis.values()) if (r.tenue && r.vu === now) S.push(r); S.sort((a, b) => a.d2 - b.d2);
    const N = REGLAGES.niveaux, hautEcran = window.__game?.pr?.renderer?.domElement?.height || 1080; let k = 0, pris = 0;
    for (const r of S) { const px = r.pixels(cam, hautEcran); while (k < 2 && (pris >= N[k].max || px < N[k].pixels * (r.lod <= k ? 0.85 : 1))) { k++; pris = 0; } r.lod = k; pris++; }
    // on ne relâche quelqu'un qu'après un vrai délai : une absence d'une image ne doit jamais faire réapparaître l'ancien modèle
    for (const [u, r] of suivis) if (!vues.has(u) || now - r.vu > REGLAGES.garde || (r.colon && (u.dead || u.downed))) lacher(u, r);
    etat.colons = [...suivis.values()].filter((r) => r.colon).length; etat.actifs = suivis.size - etat.colons;
  }
  function prendre(u, colon) {
    const r = { body: u.body, colon, G: nouvelleDemarche(u.id || 0), image: -1, vu: tReel, elan: mat(), haut: mat(), arme: mat(), arme2: mat(), depl: mat(), port: 0, corps: mat(), mort: 0, mains: [[0, 0, 0], [0, 0, 0]], cle: u.side === "hostile" ? "ennemi" : "ami" };
    if (colon) r.couleurs = couleursJambe(u); else {
      r.os = squelette(C).os; r.membres = {}; for (const k of ["cuisse", "tibia", "pied"]) for (const c of ["D", "G"]) r.membres[k + c] = mat();
      r.lod = 2; r.teinte = TEINTES[(u.look?.skin || 0) % TEINTES.length];
      r.pixels = (cam, h) => { const e = u.mesh.scale.y || 1; if (cam.isPerspectiveCamera) return (e * h * cam.projectionMatrix.elements[5]) / 2 / Math.max(0.1, u.mesh.position.distanceTo(cam.position)); return (e * h * cam.projectionMatrix.elements[5]) / 2; };
      habiller(u, r);
    }
    elan(0, 0, 0, 0, 0, r.elan); suivis.set(u, r); etat.prises++; masquer(u, r); return r;
  }
  function habiller(u, r) { r.role = u.role; r.tenue = tenueDe(u, etat.tenues); r.equipement = morceaux(r.tenue).map((m) => [m.cle, r.membres[m.os] || r.os[m.os].matrixWorld.elements, estPeau(m.cle)]); }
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
  // « ailleurs » : un autre mod vient de l'habiller, le corps humain du jeu reste donc caché
  function lacher(u, r, ailleurs) {
    suivis.delete(u); const b = r.body;
    try { if (!ailleurs) for (const m of morceauxJeu(b, r.colon)) m.visible = true; if (u._bp && typeof u._bp === "object") u._bp.wOk = false; } catch (err) { noter(err); }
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
    const sol = u.dead || u.downed || Math.abs(u.mesh.rotation.x) > 0.35 ? 0 : Math.max(-0.7, Math.min(0.1, ((u.gy || 0) + relief(u) - u.mesh.position.y) / ech));
    poserJambes(G, u, r.body, dt, tJeu || 0, sol, terrainSous(u, ech));
    if (!r.colon) { poidsPort(u, r, dt, tJeu || 0); suivreGeste(r, u, false, dt, tJeu || 0); }
    elan(G.dy, -G.lateral, G.torsion, G.penche, G.roulis, r.elan);
  }

  const relief = (u) => (!vue1 || u.mounted || u.alt > 0.2 ? 0 : u === vue1.S.unit ? Math.max(0, Math.min(1, u.mesh.position.y - (u.gy || 0))) : bosse(u.pos.x, u.pos.z));

  // hauteur du terrain sous un point du repère du corps ; un écart brusque (marche, mur, toit) est ignoré
  function terrainSous(u, ech) {
    const g = window.__game, plus = relief(u) > 0; if (!(plus || g?.L?.relief || g?.layout?.relief) || typeof g.groundY !== "function") return null;
    const p = u.mesh.position, c = Math.cos(u.mesh.rotation.y) * ech, s = Math.sin(u.mesh.rotation.y) * ech;
    return (x, z, base) => { const X = p.x + x * s - z * c, Z = p.z + x * c + z * s, h = ((g.groundY(X, Z) || 0) + (plus ? bosse(X, Z) : 0) - p.y) / ech; return Math.abs(h - base) < 0.34 ? h : base; };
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

  // ------------------------------------------------------------ gestes (soins, blessé porté, tâches de la base)
  // place et buste de la personne dans le monde (une fois par image) : r.monde = corps, r.haut = buste
  const B1 = mat(), B2 = mat(), B3 = mat(), LOC = [0, 0, 0], F1 = { x: 0, y: 0, z: 0, kx: 0, ky: 0, kz: 0 };
  function situer(u, r) {
    if (r.imageMonde === image) return r.monde; r.imageMonde = image;
    const z = u._bp && typeof u._bp === "object" && !u._bp.gone ? u._bp : null; let W, H;
    if (z) { W = z.W[0]; H = z.W[3]; } else { u.body.upper.updateWorldMatrix(true, false); W = u.mesh.matrixWorld.elements; H = u.body.upper.matrixWorld.elements; }
    calculer(u, r); mul(H, r.elan, r.haut); const g = r.geste; if (r.colon || !g?.P) return (r.monde = W);
    const P = g.P, M = r.monde2 || (r.monde2 = mat()), N = r.buste || (r.buste = mat()); for (let i = 0; i < 16; i++) M[i] = W[i];
    placer(u, g, M); if (P.marche) { P.h = r.G.haut; P.hx = 0; }
    matBuste(P, N); mul(M, TJ, B1); mul(B1, N, B2); mul(B2, TJI, B3); meler(r.haut, B3, P.couche && u.carriedBy ? 1 : g.k, r.haut); poserPieds(r, P, P.couche && u.carriedBy ? 1 : g.k);
    return (r.monde = M);
  }
  function poserPieds(r, P, k) {
    if (P.marche) return; const N = r.buste;
    for (let i = 0; i < 2; i++) {
      const o = r.G.p[i], c = i ? -1 : 1, f = i ? P.fG : P.fD, kn = i ? P.kG : P.kD, a = 0.3 * P.to;
      const hx = lerp(o.hx, P.hx + c * DIM.ecartHanche * Math.sin(a), k), hy = lerp(o.hy, P.h, k), hz = lerp(o.hz, P.hz + c * DIM.ecartHanche * Math.cos(a), k);
      resoudre(DIM.cuisse, DIM.tibia, hx, hy, hz, lerp(o.x, f[0], k), lerp(o.y, f[1], k), lerp(o.z, f[2], k), kn ? kn[0] : 1, kn ? kn[1] : 0.05, kn ? kn[2] : c * 0.2, o);
      o.hx = hx; o.hy = hy; o.hz = hz; o.tangage = lerp(o.tangage, f[3], k); o.lacet = lerp(o.lacet, c * f[4], k);
    }
  }
  const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const enLocal = (N, v) => [N[0] * v[0] + N[1] * v[1] + N[2] * v[2], N[4] * v[0] + N[5] * v[1] + N[6] * v[2], N[8] * v[0] + N[9] * v[1] + N[10] * v[2]];
  const unite = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // sens des mains : l'index le long du manche, ou la paume à plat sur le blessé
  function mainsGeste(r, P) {
    const N = r.buste, os = r.os; if (r.nomP !== P.nom) { r.nomP = P.nom; r.poignets = { D: {}, G: {} }; }
    for (const s of ["D", "G"]) {
      const pli = os._pli?.[s]; if (!pli) continue; const T = tenue(P, s === "D"), w = poignet(pli.e, pli.n, T.idx && enLocal(N, unite(T.idx)), T.doigts && unite(enLocal(N, T.doigts)), T.deux, r.poignets[s]);
      const c = os["coude" + s], b = os["bras" + s]; cadre(os, c.quaternion, pli.e, croix(pli.e, w.mi)); c.quaternion.premultiply(b.quaternion.clone().invert());
      const p = unite(croix(w.i, w.f)); orienterMain(os, s, w.f, s === "D" ? p : p.map((x) => -x));
    }
  }
  function lotOutil(n) { const o = lots.outils || (lots.outils = { __proto__: null }); return n in o ? o[n] : (o[n] = lot("outil:" + n, geometrie(C, OUTILS[n]()), 12, false)); }
  function outilsGeste(r, P, W, m) {
    const N = r.buste, liste = [[P.outil, P.prise], [P.outil2, P.prise2]]; if (P.trousse) liste.push(["trousse", { p: P.trousse, d: [0, -1, 0] }]);
    mul(W, TJ, B1);
    for (const [n, pr] of liste) {
      if (!n || !pr) continue; let p = pr.p; const i = pr.libre ? -1 : p === P.D ? 0 : p === P.G ? 1 : -1;
      if (i >= 0) { const c = m[i], e = r.os["epaule" + (i ? "G" : "D")].position, l = Math.hypot(c[0] - e.x, c[1] - e.y, c[2] - e.z) || 1, q = Math.min(1, 0.598 / l), a = e.x + (c[0] - e.x) * q, b = e.y + (c[1] - e.y) * q, z = e.z + (c[2] - e.z) * q; p = [N[0] * a + N[4] * b + N[8] * z + N[12], N[1] * a + N[5] * b + N[9] * z + N[13], N[2] * a + N[6] * b + N[10] * z + N[14]]; }
      matOutil(p, pr.d, B2); ecrire(lotOutil(n), mul(B1, B2, B3), null);
    }
  }

  // ------------------------------------------------------------ dessin d'une personne
  const M2 = mat(), M3 = mat();
  // les colons vont dans leurs lots ; pour un soldat (L nul) on garde les matrices de ses membres
  function jambes(u, r, W, L, coul) {
    mul(W, TOURNE, r.corps);
    for (let i = 0; i < 2; i++) {
      const p = r.G.p[i], c = i ? "G" : "D", S = !L && r.membres; let x = p.kx - p.hx, y = p.ky - p.hy, z = p.kz - p.hz, n = Math.hypot(x, y, z) || 1;
      segment(x / n, y / n, z / n, p.hx, p.hy, p.hz, M2); if (S) mul(r.corps, M2, S["cuisse" + c]); else ecrire(L.cuisse, mul(r.corps, M2, M3), coul?.[0]);
      x = p.x - p.kx; y = p.y - p.ky; z = p.z - p.kz; n = Math.hypot(x, y, z) || 1;
      segment(x / n, y / n, z / n, p.kx, p.ky, p.kz, M2); if (S) mul(r.corps, M2, S["tibia" + c]); else ecrire(L.tibia, mul(r.corps, M2, M3), coul?.[1]);
      const ct = Math.cos(p.tangage), st = Math.sin(p.tangage), cl = Math.cos(-p.lacet), sl = Math.sin(-p.lacet);
      M2[0] = cl * ct; M2[1] = st; M2[2] = -sl * ct; M2[3] = 0; M2[4] = -cl * st; M2[5] = ct; M2[6] = sl * st; M2[7] = 0; M2[8] = sl; M2[9] = 0; M2[10] = cl; M2[11] = 0; M2[12] = p.x; M2[13] = p.y; M2[14] = p.z; M2[15] = 1;
      if (S) mul(r.corps, M2, S["pied" + c]); else ecrire(L.pied, mul(r.corps, M2, M3), coul?.[2]);
    }
  }
  function dessiner(u, r) {
    const z = u._bp && typeof u._bp === "object" && !u._bp.gone ? u._bp : null;
    if (!u.mesh.parent || r.cache || (z && u._vOff)) return;
    let W, H;
    if (z) { W = z.W[0]; H = z.W[3]; } else { u.body.upper.updateWorldMatrix(true, false); W = u.mesh.matrixWorld.elements; H = u.body.upper.matrixWorld.elements; }
    W = situer(u, r); accessoires(r); const geste = r.colon ? null : r.geste?.P ? r.geste : null, gk = geste ? (geste.P.couche && u.carriedBy ? 1 : geste.k) : 0;
    if (r.colon) {
      jambes(u, r, W, lotsColon(), r.couleurs || BLANC);
      if (z) z.P.leaves.forEach((k, i) => {         // le buste dessiné par le jeu suit la démarche
        if (k.k !== "upper") return; const tex = z.pool.bm[k.bm]._matricesTexture; if (!tex) return;
        mul(r.haut, k.ident ? IDENT : k.lm, tex.image.data, z.ids[i] * 16); tex.needsUpdate = true;
      });
      return;
    }
    jambes(u, r, W, null);
    const al = u.anim?.al, m = r.mains, arme = al && u.anim.hlId && u.anim.hl && !u.carrying && u.toolSwing == null && !u.dead && !u.downed ? u.anim.hl : null, lg = arme ? 0.31 : 0.27;
    const q = deplacement(u, r, r.depl);
    for (let i = 0; i < 2; i++) {
      const h = manche(u, i); let x, y, zz;
      if (h) [x, y, zz] = h; else if (al) { const f = al[i * 2 + 1]; x = f[12] - f[4] * lg; y = f[13] - f[5] * lg; zz = f[14] - f[6] * lg; } else { x = i ? 0.2 : -0.2; y = 0; zz = 0.1; }
      if (q && !h) { const a = x, b = y, c = zz; x = q[0] * a + q[4] * b + q[8] * c + q[12]; y = q[1] * a + q[5] * b + q[9] * c + q[13]; zz = q[2] * a + q[6] * b + q[10] * c + q[14]; }
      m[i][0] = zz; m[i][1] = y; m[i][2] = -x;
    }
    if (geste) for (let i = 0; i < 2; i++) { versLocal(r.buste, i ? geste.P.G : geste.P.D, LOC); for (let j = 0; j < 3; j++) m[i][j] = lerp(m[i][j], LOC[j], gk); }
    // l'arme donne la position des poignets et le sens des mains
    let T = null;
    if (arme && !geste) { const v = (k) => { let x = arme[k], y = arme[k + 1], z = arme[k + 2]; if (q) { const a = x, b = y, c = z; x = q[0] * a + q[4] * b + q[8] * c; y = q[1] * a + q[5] * b + q[9] * c; z = q[2] * a + q[6] * b + q[10] * c; } return [z, y, -x]; }; T = prise(m[1], m[0], v(0), v(4)); m[1] = T.G.poignet; m[0] = T.D.poignet; }
    const calme = (u.anim?.idle || 0) * (1 - (u.anim?.aim || 0));
    poserHaut(r.os, m, { chute: geste?.P.couche ? r.mort * (1 - gk) : r.mort, coteChute: (u.id || 0) & 1 ? 1 : -1, regard: -r.G.torsion * 0.8 + calme * 0.45 * Math.sin((tJeu || 0) * 0.35 + r.G.graine) * doux(Math.sin((tJeu || 0) * 0.23 + r.G.graine * 2) * 2), hoche: -r.G.penche * 0.6, charniere: !!geste && gk > 0.5, poids: (gk - 0.5) * 2, pole: geste && gk > 0.5 ? [geste.P.cD || geste.P.kd, geste.P.cG || (geste.P.kd && [geste.P.kd[0], geste.P.kd[1], -geste.P.kd[2]])].map((v) => v && enLocal(r.buste, v)) : null, avantBras: geste ? 0.33 : arme ? 0.25 : 0 });
    if (geste) { const P = geste.P, a = r.os.tete.rotation; a.set(0, lerp(a.y, P.ty, gk), lerp(a.z, -P.th, gk)); if (gk > 0.5) { mainsGeste(r, P); outilsGeste(r, P, W, m); } }
    if (T) { orienterMain(r.os, "G", T.G.doigts, T.G.paume); orienterMain(r.os, "D", T.D.doigts, T.D.paume); }
    mul(r.haut, TOURNE, M3); r.os.racine.matrix.fromArray(M3); r.os.racine.updateMatrixWorld(true);
    const f = famille(r); for (const [k, g, peau] of r.equipement) ecrire(lotSoldat(f, r.lod, k), g, peau ? r.teinte : null);
  }
  const IDENT = Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), BLANC = [[0.12, 0.12, 0.1], [0.12, 0.12, 0.1], [0.03, 0.03, 0.03]].map((c) => Float32Array.from(c));

  // ------------------------------------------------------------ avant et après le dessin des corps par le jeu
  function avant(camera) {
    const g = window.__game; if (!g?.scene || !camera) return false;
    const bras = trouverBras(g); if (!bras || !preparer(g, bras)) return false;
    if (!etat.actif) { if (suivis.size) { lacherTout(); return true; } return false; }
    vue1 = premiere(); const principale = vue1 ? vue1.cam : g.pr?.camera;
    if (principale && camera !== principale) { if (vue1) cacher(); return suivis.size > 0; }
    // le jeu garde « hors écran » ce que l'ancienne vue ne montrait pas, et ne l'anime plus
    if (vue1) for (const u of g.units || []) if (u._vOff && u.mesh && u.mesh.position.distanceToSquared(camera.position) < 6400) u._vOff = false;
    image++; const now = performance.now() / 1000; tReel = now;
    const t = typeof g.time === "number" ? g.time : now; dt = tJeu === null ? 0 : Math.max(0, Math.min(0.25, t - tJeu)); tJeu = t;
    if (now - (menage.t || 0) > 10) { menage.t = now; menage(); }
    if (now - (avant.t || 0) > 0.25) { avant.t = now; camera.updateMatrixWorld?.(); choisir(g, camera); }
    cacher();
    return true;
  }
  function apres() {
    if (!lots) return;
    for (const k in lots) for (const j in lots[k] || {}) if (lots[k][j]) lots[k][j].n = 0;
    for (const [u, r] of suivis) try { dessiner(u, r); } catch (err) { noter(err); }
    for (const k in lots) for (const j in lots[k] || {}) { const l = lots[k][j]; if (!l) continue; l.m.count = l.n; l.m.visible = l.n > 0; l.m.instanceMatrix.needsUpdate = true; if (l.m.instanceColor) l.m.instanceColor.needsUpdate = true; }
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
