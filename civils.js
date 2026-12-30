// Civils réalistes — Dropnauts (partie du mod Soldats réalistes)
// Remplace le dessin des civils et des colons proches de la caméra par des personnages 3D animés
// (modèles « Ultimate Modular Men / Women » de Quaternius, CC0), mélangés et recolorés en 28 variantes.
// Le comportement des civils (déplacements, fuite, travail) reste celui du jeu ; seul le dessin change.

const REGLAGES = { distance: 40, maximum: 30, intervalle: 0.35, echelleAdulte: 0.95 };

export default function setupCivils(baseUrl, test = null) {
  const etat = window.__civilsRealistes = { actif: true, actifs: 0, erreurs: [], pret: false, variantes: 0 };
  const err = (e) => { if (etat.erreurs.length < 30) etat.erreurs.push(String(e?.stack || e?.message || e)); };
  let K = null;               // classes Three.js du jeu + chargeur GLB
  let VAR = null, ADULTES = [], ENFANTS = [];
  const GLB = new Map();      // "Male/Suit" -> gltf
  const rigs = new Map();     // unité -> { holder, mix, actions, cur, ... }
  let scene = null, cam = null, dernier = 0;

  // ---- 1. classes du jeu : on importe les mêmes modules que le jeu (même Three.js), trouvés par leur nom de fichier
  async function preparer() {
    const noms = performance.getEntriesByType("resource").map((e) => e.name);
    let urlGltf = test?.gltf || noms.find((n) => /\/GLTFLoader-[\w-]+\.js/.test(n));
    let urlThree = test?.three || noms.find((n) => /\/three-[\w-]+\.js/.test(n));
    if (!urlGltf || !urlThree) {
      const boot = noms.find((n) => /\/boot-[\w-]+\.js/.test(n)) || [...document.scripts].map((s) => s.src).find((s) => /boot-/.test(s));
      const txt = await (await fetch(boot)).text();
      const base = boot.slice(0, boot.lastIndexOf("/") + 1);
      urlGltf ||= base + txt.match(/GLTFLoader-[\w-]+\.js/)[0];
      urlThree ||= base + txt.match(/three-[\w-]+\.js/)[0];
    }
    const [mG, mT] = await Promise.all([import(urlGltf), import(urlThree)]);
    const vals = Object.values(mT).filter((v) => typeof v === "function" && v.prototype);
    const AnimationMixer = vals.find((v) => "clipAction" in v.prototype && "stopAllAction" in v.prototype);
    const LoopOnce = 2200;
    if (!mG.GLTFLoader || !AnimationMixer) throw new Error("classes Three.js introuvables");
    K = { loader: new mG.GLTFLoader(), AnimationMixer, LoopOnce };
    VAR = await (await fetch(baseUrl + "variantes.json")).json();
    for (const [nom, v] of Object.entries(VAR)) (v.echelle ? ENFANTS : ADULTES).push(nom);
    etat.variantes = ADULTES.length + ENFANTS.length;
    etat.pret = true;
  }
  const charger = (g, n) => {
    const k = g + "/" + n;
    if (!GLB.has(k)) GLB.set(k, K.loader.loadAsync(baseUrl + "modeles/" + k + ".glb"));
    return GLB.get(k);
  };
  const partie = (o) => { const s = o.name + " " + (o.parent?.name || ""); return /Pistol|Backpack|Sword/i.test(s) ? "acc" : /Head/i.test(s) ? "tete" : /Body/i.test(s) ? "haut" : /Legs|Pants/i.test(s) ? "bas" : /Feet/i.test(s) ? "pieds" : "?"; };
  const hex = (s) => parseInt(s, 16);
  const mul = (h, k) => ((((h >> 16) & 255) * k) << 16) | ((((h >> 8) & 255) * k) << 8) | ((h & 255) * k);

  // ---- 2. assemblage d'une variante : squelette du modèle de base, morceaux (tête, haut, bas, pieds) pris dans d'autres tenues
  async function construire(nom) {
    const sp = VAR[nom], g = sp.g;
    const base = await charger(g, g === "Male" ? "Casual_2" : "Casual");
    const anims = base.animations;
    const corps = await charger(g, sp.haut[0]);
    const root = corps.scene.clone(true);           // copie des os (les maillages sont refaits plus bas)
    const os = {}; root.traverse((o) => { if (o.isBone) os[o.name] = o; });
    const vieux = []; root.traverse((o) => { if (o.isSkinnedMesh || o.isMesh) vieux.push(o); });
    const parent = vieux[0]?.parent || root;
    for (const m of vieux) m.parent?.remove(m);
    const peau = sp.peau ? hex(sp.peau) : null, cheveux = sp.cheveux ? hex(sp.cheveux) : null;
    for (const p of ["tete", "haut", "bas", "pieds", "acc"]) {
      const ent = sp[p]; if (!ent) continue;
      const src = await charger(g, ent[0]), cols = ent[1] || {};
      src.scene.traverse((o) => {
        if (!o.isSkinnedMesh || partie(o) !== p) return;
        if (p === "acc" && ent[2] && !new RegExp(ent[2]).test(o.parent?.name || "")) return;
        const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
          const c = m.clone(), n = m.name;
          if (/^Skin/.test(n) && peau != null) c.color.setHex(n === "Skin_Darker" ? mul(peau, 0.85) : peau);
          else if (/Hair|Eyebrows|Moustache/.test(n) && cheveux != null && p === "tete") c.color.setHex(cheveux);
          if (cols[n] !== undefined) c.color.setHex(hex(cols[n]));
          return c;
        });
        const sk = new o.skeleton.constructor(o.skeleton.bones.map((b) => os[b.name]), o.skeleton.boneInverses);
        const m = new o.constructor(o.geometry, mats.length > 1 ? mats : mats[0]);
        m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false;
        parent.add(m); m.bind(sk, o.bindMatrix);
      });
    }
    if (sp.tete_k) { const hb = Object.values(os).find((b) => /^Head$/i.test(b.name)); if (hb) root.userData.tete = [hb, sp.tete_k]; }
    return { root, anims, sp };
  }

  // ---- 3. choix des civils à remplacer
  const civil = (u) => u && (u.civilian || u.colonist || u.role === "civilian" || u.role === "colonist") && !u.isVehicle && !u.mounted && !u.boarded && u.mesh;
  const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  function choisir(g) {
    if (!cam) return;
    cam.updateMatrixWorld?.(); const cp = cam.position, liste = [];
    for (const u of [...(g.units || []), ...(g.corpses || [])]) {
      if (!civil(u) || !u.mesh.parent) continue;
      const d = u.mesh.position.distanceTo(cp); if (d > REGLAGES.distance * 2.2) continue;
      const v = u.mesh.position.clone().project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) continue;
      liste.push([d, u]);
    }
    liste.sort((a, b) => a[0] - b[0]);
    const voulus = new Set(liste.slice(0, REGLAGES.maximum).map((x) => x[1]));
    for (const [u, r] of rigs) if (!voulus.has(u) && !r.enCours) retirer(u, r);
    for (const u of voulus) if (!rigs.has(u)) installer(u);
    etat.actifs = rigs.size;
  }
  function installer(u) {
    const r = { enCours: true, pret: false, px: u.mesh.position.x, pz: u.mesh.position.z, vit: 0 };
    rigs.set(u, r);
    const liste = u.kid && ENFANTS.length ? ENFANTS : ADULTES;
    const nom = liste[hash(u.id ?? u.name ?? u.seed ?? Math.random()) % liste.length];
    construire(nom).then(({ root, anims, sp }) => {
      r.enCours = false;
      if (!rigs.has(u)) return;
      const holder = new root.constructor();
      r.holder = holder; holder.matrixAutoUpdate = false; holder.add(root);
      // le jeu réduit déjà la taille des enfants (0,75) : on complète pour arriver à la taille de la variante
      r.ech = sp.echelle ? sp.echelle / (u.kid ? 0.75 : 1) : REGLAGES.echelleAdulte * (sp.g === "Female" ? 0.97 : 1);
      root.scale.setScalar(r.ech);
      r.root = root; r.mix = new K.AnimationMixer(root);
      const clip = (re) => anims.find((a) => re.test(a.name));
      r.actions = { idle: clip(/^Idle$/), walk: clip(/^Walk$/), run: clip(/^Run$/), death: clip(/^Death$/), hit: clip(/^HitRecieve$/) };
      for (const k in r.actions) if (r.actions[k]) r.actions[k] = r.mix.clipAction(r.actions[k]);
      if (r.actions.death) { r.actions.death.setLoop(K.LoopOnce, 1); r.actions.death.clampWhenFinished = true; }
      r.mix.update(Math.random() * 3);
      r.pret = true;
    }).catch((e) => { err(e); r.enCours = false; rigs.delete(u); });
  }
  function cacherJeu(u, cacher) { u.mesh.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { if (cacher) { if (o.visible) { o.visible = false; (o.userData.__civCache ||= true); } } else if (o.userData.__civCache) { o.visible = true; delete o.userData.__civCache; } } }); }
  function retirer(u, r) { try { cacherJeu(u, false); r.holder?.parent?.remove(r.holder); r.mix?.stopAllAction(); } catch (_) {} rigs.delete(u); }

  // ---- 4. animation : marche / course selon la vitesse réelle, chute à la mort
  function jouer(r, nom, fondu = 0.25) {
    if (r.cur === nom) return; const a = r.actions[nom]; if (!a) return;
    const b = r.cur && r.actions[r.cur];
    a.reset(); a.play(); if (b) a.crossFadeFrom(b, fondu, false); r.cur = nom;
  }
  function animer(u, r, dt) {
    if (!r.pret) return;
    const p = u.mesh.position;
    if (!u.mesh.parent) { retirer(u, r); return; }
    cacherJeu(u, true);
    const v = Math.hypot(p.x - r.px, p.z - r.pz) / Math.max(1e-3, dt); r.px = p.x; r.pz = p.z;
    r.vit += (Math.min(9, v) - r.vit) * Math.min(1, dt * 5);
    const mort = u.dead || u._dead || u.downed || u._downed || u.alive === false;
    if (mort) jouer(r, "death", 0.15);
    else if (r.vit > 2.6 && r.actions.run) { jouer(r, "run"); r.actions.run.timeScale = Math.min(1.5, r.vit / 4.2); }
    else if (r.vit > 0.25) { jouer(r, "walk"); r.actions.walk.timeScale = Math.max(0.6, Math.min(1.6, r.vit / 1.5)); }
    else jouer(r, "idle", 0.4);
    r.mix.update(dt);
    if (r.root.userData.tete) { const [hb, k] = r.root.userData.tete; hb.scale.setScalar(k); }
    let vu = true; for (let o = u.mesh; o; o = o.parent) if (!o.visible && !o.userData.__civCache) { vu = false; break; }
    if (r.holder.parent !== scene) scene.add(r.holder);
    r.holder.visible = vu;
    u.mesh.updateWorldMatrix(true, false); r.holder.matrix.copy(u.mesh.matrixWorld); r.holder.updateMatrixWorld(true);
  }

  // ---- 5. branchement : avant chaque rendu de la scène du jeu
  function maj(camera) {
    const g = window.__game; if (!g || !g.scene) return;
    cam = camera || cam; scene = g.scene;
    if (!etat.pret) { if (!maj.lance) { maj.lance = true; preparer().catch((e) => { err(e); maj.lance = false; }); } return; }
    const now = performance.now(), dt = Math.min(0.1, (now - (dernier || now)) / 1000); dernier = now;
    maj.t = (maj.t || 0) + dt; if (maj.t > REGLAGES.intervalle) { maj.t = 0; choisir(g); }
    for (const [u, r] of rigs) { try { animer(u, r, dt); } catch (e) { err(e); retirer(u, r); } }
  }
  const brancher = () => {
    const g = window.__game;
    if (!g || !g.scene) return setTimeout(brancher, 1000);
    if (g.scene.__civilsBranche) return;
    const avant = g.scene.onBeforeRender;
    g.scene.onBeforeRender = function (renderer, sc, camera, ...rest) {
      try { avant && avant.call(this, renderer, sc, camera, ...rest); } catch (_) {}
      try { maj(camera); } catch (e) { err(e); }
    };
    g.scene.__civilsBranche = true;
  };
  const surveiller = () => { const g = window.__game; if (g?.scene && !g.scene.__civilsBranche) { for (const [u, r] of [...rigs]) retirer(u, r); brancher(); } setTimeout(surveiller, 3000); };
  brancher(); surveiller();
  etat.retirerTout = () => { for (const [u, r] of [...rigs]) retirer(u, r); };
  return etat;
}
