// Outils et objets tenus pendant les gestes. Origine = main du haut ; la tête de l'outil est vers -y ; x = côté tourné vers le ciel.
import * as F from "./formes.js?v=1.0.0";
const T = F.transformer, BOIS = 0x8a6238, BOISF = 0x5f4326, FER = 0x6d7378, FERC = 0x9aa1a6, NOIR = 0x26282b, BLANC = 0xe6e3da, ROUGE = 0xb3261e;
const barre = (r, l, y = 0, x = 0, z = 0) => T(F.membre(r, r, l, { seg: 7, anneaux: 1 }), { x, y, z });      // le long de -y, depuis y
// boîte centrée en (x, y, z)
const bo = (w, h, d, o) => T(F.boite(w, h, d), { ...o, y: (o?.y || 0) - h / 2 });
const disque = (r, h, o, c = 12) => T(F.prisme(r, h, c), o);
export const OUTILS = {
  houe: () => [[barre(0.015, 1.35, 0.25), BOIS], [bo(0.17, 0.02, 0.15, { x: -0.08, y: -1.08 }), FER]],
  hache: () => [[barre(0.017, 0.78, 0.06), BOIS], [bo(0.19, 0.085, 0.028, { x: -0.05, y: -0.64 }), FER], [bo(0.03, 0.13, 0.012, { x: -0.15, y: -0.618 }), FERC]],
  pioche: () => [[barre(0.019, 0.92, 0.06), BOIS], [bo(0.52, 0.045, 0.04, { y: -0.82 }), FER], [bo(0.06, 0.03, 0.03, { x: -0.28, y: -0.83 }), FERC]],
  scie: () => [[bo(0.13, 0.12, 0.028, { y: 0.03 }), BOISF], [bo(0.1, 0.52, 0.006, { y: -0.29 }), FERC]],
  pelle: () => [[barre(0.016, 1.02, 0.06), BOIS], [bo(0.03, 0.03, 0.13, { y: 0.08 }), BOISF], [bo(0.02, 0.3, 0.24, { x: -0.012, y: -0.94 }), FER]],
  fourche: () => [[barre(0.016, 1.08, 0.06), BOIS], [bo(0.02, 0.025, 0.22, { y: -1.0 }), FER], ...[-0.1, -0.034, 0.034, 0.1].map((z) => [barre(0.006, 0.28, -1.02, 0, z), FER])],
  balai: () => [[barre(0.013, 1.2, 0.12), BOIS], [bo(0.07, 0.05, 0.3, { y: -1.05 }), BOISF], [bo(0.06, 0.12, 0.3, { y: -1.1 }), 0xb79a55]],
  transplantoir: () => [[barre(0.014, 0.12, 0.04), BOIS], [bo(0.012, 0.15, 0.07, { y: -0.08 }), FERC]],
  marteau: () => [[barre(0.014, 0.33, 0.05), BOIS], [bo(0.13, 0.045, 0.042, { y: -0.25 }), FER]],
  cle: () => [[bo(0.012, 0.24, 0.028, { y: -0.07 }), FERC], [bo(0.014, 0.06, 0.07, { y: -0.2 }), FERC]],
  ecuelle: () => [[T(F.prisme(0.05, 0.055, 14, { rHaut: 0.08 }), { rx: Math.PI, y: -0.045 }), 0x9d5b34], [disque(0.07, 0.006, { y: -0.074 }, 14), 0xc79a4b]],
  cuillere: () => [[bo(0.006, 0.13, 0.01, { y: 0.01 }), FERC], [bo(0.01, 0.04, 0.03, { y: -0.11 }), FERC]],
  objet: () => [[bo(0.1, 0.13, 0.1), 0x4f7a8a], [bo(0.105, 0.03, 0.105, { y: 0.02 }), 0xc9a03c]],
  caisse: () => [[bo(0.36, 0.3, 0.4), 0x8b6b42], ...[-1, 1].flatMap((s) => [[bo(0.375, 0.035, 0.415, { y: s * 0.12 }), 0x5f4830]]), [bo(0.375, 0.302, 0.05), 0x6e5434]],
  buche: () => [[barre(0.07, 0.46, 0.23), BOISF], [disque(0.062, 0.47, { y: -0.235 }, 10), 0xc79f6a]],
  ballon: () => [[T(F.lisser(F.boite(0.2, 0.2, 0.2), { iterations: 3, force: 0.6 }), { y: -0.1 }), 0xece7da], [T(F.lisser(F.boite(0.206, 0.09, 0.12), { iterations: 2, force: 0.5 }), { y: -0.045 }), 0x2a2c30]],
  cigarette: () => [[barre(0.0045, 0.055, 0.0), BLANC], [barre(0.0052, 0.01, -0.052), 0xff6a1a]],
  pancarte: () => [[barre(0.015, 1.15, 0.3), BOIS], [bo(0.02, 0.4, 0.6, { y: -0.62 }), BLANC], ...[0.1, 0, -0.1].map((y, i) => [bo(0.024, 0.035, [0.42, 0.34, 0.46][i], { y: -0.62 + y }), i === 1 ? ROUGE : NOIR])],
  bande: () => [[barre(0.032, 0.07, 0.035), BLANC], [barre(0.014, 0.074, 0.037), 0xb9b4a6]],
  attelle: () => [[bo(0.03, 0.42, 0.07, { x: 0.07 }), 0xd07a2a], ...[-0.13, 0.13].map((y) => [bo(0.035, 0.035, 0.18, { x: 0.075, y }), NOIR])],
  compresse: () => [[bo(0.16, 0.035, 0.16), BLANC], [bo(0.09, 0.038, 0.09), ROUGE]],
  seringue: () => [[barre(0.011, 0.09, 0.03), 0xd7e6ea], [barre(0.014, 0.012, 0.045), 0x3a6ea5], [barre(0.0025, 0.04, -0.06), FERC]],
  trousse: () => [[bo(0.2, 0.18, 0.3, { y: 0.09 }), 0x4a5439], [bo(0.205, 0.09, 0.03, { y: 0.1 }), BLANC], [bo(0.205, 0.03, 0.09, { y: 0.1 }), BLANC], [bo(0.05, 0.03, 0.14, { y: 0.195 }), NOIR]],
};
