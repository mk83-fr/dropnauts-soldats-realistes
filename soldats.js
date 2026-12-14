// Soldats réalistes — Dropnauts
// Remplace le dessin des soldats proches de la caméra par un soldat articulé (bassin, buste, tête, bras, coudes, mains,
// cuisses, genoux, pieds) avec des animations procédurales : marche, course, visée, recul, rechargement, choc et chute,
// arme lâchée qui tombe au sol. Le comportement des soldats (déplacements, tirs, collisions) reste celui du jeu.
import { construireSoldat, PALETTE, DIM } from "./soldat.js?v=1.0.0";

const VERSION = "1.0.5";
const REGLAGES = { distance: 42, maximum: 40, intervalle: 0.3 };
const PALETTE_ENNEMI = { ...PALETTE, treillis: 0x4a4a44, treillisSombre: 0x37372f, gilet: 0x2e2e2a, poche: 0x3a3a34, casque: 0x34342e, sangle: 0x26241f, gants: 0x1f1e1b };
const typeArme = (u) => { const w = String(u.weapon || u.weaponKey || u.role || ""); return /mg|lmg|gpmg|gunner/i.test(w) || u.role === "gunner" ? "mg" : /marks|snip|dmr|recon/i.test(w) || u.role === "recon" ? "marksman" : "rifle"; };

export default function setup() {
  const etat = window.__soldatsRealistes = { version: VERSION, actifs: 0, erreurs: [], pret: false };
  let C = null, scene = null, cam = null, dernier = 0, horloge = 0;
  const rigs = new Map();   // unité → { S, os, caches, plus... }

  // classes Three.js et matériau récupérés sur les objets du jeu
  function preparer(g) {
    const u = (g.units || []).find((x) => x && x.body && x.body.upper && x.body.legL && !x.isVehicle);
    if (!u) return false;
    let ref = null; u.body.g.traverse((o) => { if (!ref && o.isMesh && o.geometry?.attributes?.position) ref = o; });
    // le jeu utilise surtout des matériaux Lambert : on prend la même famille (Standard, sinon Lambert, sinon Phong)
    const types = ["MeshStandardMaterial", "MeshLambertMaterial", "MeshPhongMaterial"], trouves = {};
    g.scene.traverse((o) => { const m = o.isMesh && o.material && !Array.isArray(o.material) ? o.material : null; if (m && types.includes(m.type) && !trouves[m.type]) trouves[m.type] = m; });
    const std = trouves.MeshStandardMaterial || trouves.MeshLambertMaterial || trouves.MeshPhongMaterial;
    if (!ref || !std) return false;
    const materiau = new std.constructor({ vertexColors: true });
    if (std.type === "MeshStandardMaterial") { materiau.roughness = 0.85; materiau.metalness = 0.02; }
    C = { Group: u.body.upper.constructor, Mesh: ref.constructor, Geometry: ref.geometry.constructor, Attribute: ref.geometry.attributes.position.constructor, materiau };
    etat.pret = true;
    return true;
  }
  const humain = (u) => u && u.weapon !== "unarmed" && u.body && u.body.legL && u.body.upper && !u.isVehicle && u.role !== "civilian" && !u.civilian && !u._zm && !u._zTenueMesh && u.mesh;

  function installer(u) {
    const b = u.body, hostile = u.side !== "friendly";
    const R = construireSoldat(C, hostile ? PALETTE_ENNEMI : PALETTE, typeArme(u));
    const os = R.os, rot = -Math.PI / 2;
    os.haut.rotation.y = rot; os.hancheG.rotation.y = rot; os.hancheD.rotation.y = rot;
    os.hancheG.position.set(0, 0, 0); os.hancheD.position.set(0, 0, 0);
    // le jeu recalcule à chaque image le calque de tout ce qui est rangé dans le corps du soldat (dessin par lots) :
    // nos pièces restent donc dans la scène, dans des porteurs qui recopient la position des groupes du jeu
    const porteurs = [[b.upper, os.haut], [b.legL, os.hancheG], [b.legR, os.hancheD]].map(([src, piece]) => {
      const h = new C.Group(); h.matrixAutoUpdate = false; h.add(piece); scene.add(h); return { src, h };
    });
    const nous = new Set(); for (const o of [os.haut, os.hancheG, os.hancheD]) o.traverse((x) => nous.add(x));
    const r = { R, os, body: b, nous, porteurs, vit: 0, px: u.mesh.position.x, pz: u.mesh.position.z, rlStart: 0, rlDur: 0, mort: 0, armeLibre: null };
    rigs.set(u, r);
    return r;
  }
  function cacherJeu(r, cacher) {
    for (const grp of [r.body.upper, r.body.legL, r.body.legR]) for (const c of grp.children) if (!r.nous.has(c) && c.isMesh) c.visible = !cacher;
    for (const p of r.porteurs) p.h.visible = cacher;
  }
  function retirer(u, r) {
    try { cacherJeu(r, false); for (const p of r.porteurs) p.h.parent?.remove(p.h); r.armeLibre?.a.parent?.remove(r.armeLibre.a); } catch (_) {}
    rigs.delete(u);
  }

  // choix des soldats à animer : les plus proches de la caméra
  function choisir(g) {
    if (!cam) return;
    // soldats visibles à l'écran (projection par la caméra du jeu), les plus proches d'abord
    cam.updateMatrixWorld?.(); const cp = cam.position, liste = [];
    for (const u of g.units || []) {
      if (!humain(u) || !u.mesh.visible || !u.mesh.parent) continue;
      const v = u.mesh.position.clone().project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) continue;
      liste.push([u.mesh.position.distanceTo(cp), u]);
    }
    liste.sort((a, b) => a[0] - b[0]);
    const voulus = new Set(liste.slice(0, REGLAGES.maximum).map((x) => x[1]));
    for (const [u, r] of rigs) if (!voulus.has(u) || r.body !== u.body) retirer(u, r);
    for (const u of voulus) if (!rigs.has(u)) { try { installer(u); } catch (err) { etat.erreurs.push(String(err?.message || err)); voulus.delete(u); } }
    etat.actifs = rigs.size;
  }

  // animation d'un soldat à partir de l'état du jeu
  function animer(u, r, dt, now) {
    const b = u.body, p = u.mesh.position;
    if (r.body !== b) return;
    cacherJeu(r, true);
    const v = Math.hypot(p.x - r.px, p.z - r.pz) / Math.max(1e-3, dt); r.px = p.x; r.pz = p.z;
    r.vit += (Math.min(8, v) - r.vit) * Math.min(1, dt * 6);
    const tir = u.target || (now - (u.lastShot || -1e9)) < 1500;
    r.visee = (r.visee ?? 0) + ((tir ? 1 : 0) - (r.visee ?? 0)) * Math.min(1, dt * 5);
    const recul = typeof u.anim?.recoil === "number" ? Math.min(1, u.anim.recoil) : Math.max(0, 1 - (now - (u.lastShot || -1e9)) / 90);
    // rechargement : progression d'après le temps restant
    let rl = -1;
    if (u.reloading > 0) { if (!r.rlDur || u.reloading > r.rlRest + 1e-3) { r.rlDur = u.reloading; } r.rlRest = u.reloading; rl = 1 - u.reloading / Math.max(1e-3, r.rlDur); } else { r.rlDur = 0; r.rlRest = 0; }
    // chute
    const mort = u.dead || u.downed;
    if (mort) r.mort = Math.min(1, r.mort + dt / 1.4); else r.mort = 0;
    const e = { cuisseG: -b.legL.rotation.x, cuisseD: -b.legR.rotation.x, vitesse: r.vit, visee: r.visee, recul, recharge: rl, accroupi: 0, t: horloge,
      chute: r.mort, coteChute: 1, jambesHeritees: true, armeLibre: !!r.armeLibre };
    r.R.poser(e);
    // recopie la position des groupes du jeu (déjà calculée pour cette image)
    let vu = true; for (let o = u.mesh; o; o = o.parent) if (!o.visible) { vu = false; break; }
    for (const pt of r.porteurs) { pt.h.visible = vu; if (pt.h.parent !== scene) scene.add(pt.h); pt.src.updateWorldMatrix(true, false); pt.h.matrix.copy(pt.src.matrixWorld); pt.h.updateMatrixWorld(true); }
    // arme lâchée à la mort : elle tombe au sol à côté du soldat
    if (r.mort > 0.1 && !r.armeLibre && scene) {
      const a = r.os.arme; u.mesh.updateMatrixWorld(true); scene.attach(a);
      const ang = Math.random() * 6.28; r.armeLibre = { a, vy: 0.8, vx: Math.cos(ang) * 0.6, vz: Math.sin(ang) * 0.6, w: 4, sol: p.y + 0.04 };
    }
    const L = r.armeLibre;
    if (L && L.vy !== null) {
      L.vy -= 9.8 * dt; L.a.position.y += L.vy * dt; L.a.position.x += L.vx * dt; L.a.position.z += L.vz * dt; L.a.rotation.z += L.w * dt;
      if (L.a.position.y < L.sol) { L.a.position.y = L.sol; L.vy = Math.abs(L.vy) * 0.3; L.vx *= 0.4; L.vz *= 0.4; L.w *= 0.3; if (L.vy < 0.35) { L.vy = null; L.a.rotation.x = 0; } }
    }
    if (!mort && L) { L.a.parent?.remove(L.a); r.os.poitrine.add(L.a); r.armeLibre = null; }   // relevé par un infirmier
  }

  function maj(camera) {
    const g = window.__game; if (!g || !g.scene) return;
    cam = camera || cam; scene = g.scene;
    if (!C) { const t = performance.now(); if (t - (maj.essai || 0) < 2000) return; maj.essai = t; if (!preparer(g)) return; }
    const now = performance.now(), dt = Math.min(0.1, (now - (dernier || now)) / 1000); dernier = now; horloge += dt;
    choisir.t = (choisir.t || 0) + dt;
    if (choisir.t > REGLAGES.intervalle) { choisir.t = 0; choisir(g); }
    const tps = (typeof g.time === "number" ? g.time : now);
    for (const [u, r] of rigs) { try { if (!u.mesh.parent) { retirer(u, r); continue; } animer(u, r, dt, tps > 1e3 ? tps : now); } catch (err) { if (etat.erreurs.length < 20) etat.erreurs.push(String(err?.message || err)); retirer(u, r); } }
  }

  // branchement : juste avant chaque rendu de la scène du jeu (la caméra est fournie)
  const brancher = () => {
    const g = window.__game;
    if (!g || !g.scene) return setTimeout(brancher, 1000);
    if (g.scene.__soldatsBranche) return;
    const avant = g.scene.onBeforeRender;
    g.scene.onBeforeRender = function (renderer, sc, camera, ...rest) {
      try { avant && avant.call(this, renderer, sc, camera, ...rest); } catch (_) {}
      try { maj(camera); } catch (err) { if (etat.erreurs.length < 20) etat.erreurs.push(String(err?.message || err)); }
    };
    g.scene.__soldatsBranche = true;
    setTimeout(brancher, 3000);   // la scène peut être remplacée (changement de carte) : on revérifie
  };
  const surveiller = () => { const g = window.__game; if (g?.scene && !g.scene.__soldatsBranche) { rigs.clear(); C = null; brancher(); } setTimeout(surveiller, 3000); };
  brancher(); surveiller();
  etat.retirerTout = () => { for (const [u, r] of [...rigs]) retirer(u, r); };
  return etat;
}
