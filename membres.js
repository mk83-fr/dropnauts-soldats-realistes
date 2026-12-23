// Petites fonctions de matrices (tableaux de 16 nombres, rangés par colonnes comme Three.js), sans dépendance.
export const mat = () => new Float64Array(16);
export function mul(a, b, o, d = 0) {
  for (let c = 0; c < 4; c++) { const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = c === 3 ? 1 : 0;
    o[d + c * 4] = a[0] * x + a[4] * y + a[8] * z + a[12] * w; o[d + c * 4 + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w; o[d + c * 4 + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w; o[d + c * 4 + 3] = w; }
  return o;
}
// segment : l'axe -y va de e dans la direction d (unitaire), sans torsion ; même convention que les bras du jeu
export function segment(dx, dy, dz, ex, ey, ez, r) {
  const i = 1 - dy;
  if (i < 1e-6) { r[0] = -1; r[1] = r[2] = r[4] = r[6] = r[8] = r[9] = 0; r[5] = -1; r[10] = 1; }
  else { const l = 1 / i, c = l * dx * dz; r[0] = 1 - l * dx * dx; r[1] = dx; r[2] = -c; r[4] = -dx; r[5] = -dy; r[6] = -dz; r[8] = -c; r[9] = dz; r[10] = 1 - l * dz * dz; }
  if (i >= 1e-6) r[5] = -dy;
  r[3] = r[7] = r[11] = 0; r[12] = ex; r[13] = ey; r[14] = ez; r[15] = 1; return r;
}
// léger mouvement ajouté au buste (repère du jeu : z = avant) : montée, côté, torsion, inclinaison, roulis
export function elan(dy, dx, torsion, penche, roulis, r) {
  const cy = Math.cos(torsion), sy = Math.sin(torsion), cx = Math.cos(penche), sx = Math.sin(penche), cz = Math.cos(roulis), sz = Math.sin(roulis);
  r[0] = cy * cz + sy * sx * sz; r[1] = cx * sz; r[2] = -sy * cz + cy * sx * sz; r[3] = 0;
  r[4] = -cy * sz + sy * sx * cz; r[5] = cx * cz; r[6] = sy * sz + cy * sx * cz; r[7] = 0;
  r[8] = sy * cx; r[9] = -sx; r[10] = cy * cx; r[11] = 0; r[12] = dx; r[13] = dy; r[14] = 0; r[15] = 1; return r;
}
// repère du corps (x = avant, z = droite) → repère du jeu (z = avant, x = gauche)
export const TOURNE = Float64Array.from([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1]);
