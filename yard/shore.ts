// ---- where the land meets the sea ----
// Plain arithmetic, no scene. LAND is the outline of everything that stands in the sea south of the mainland's shore
// (y 296): the port, the moles, the spit, the islands. The sea's own drawing (kernel/light.ts) reads one map made of
// them, how far each metre of water is from the nearest shore, and rolls its surf in along it.
export type Pt = number[];
export const SHORE_Y = 296;
export const LAND: Pt[][] = [];
export const landfall = (poly: Pt[]) => { LAND.push(poly); return poly; };
export const rectPoly = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// an outline with its corners rounded by r (made land: a spit, a runway's platform)
export function roundPoly(pts: Pt[], r: number, n = 7): Pt[] {
  const out: Pt[] = [];
  pts.forEach((b, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], c = pts[(i + 1) % pts.length], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, l1 / 2, l2 / 2);
    const p = [b[0] + (a[0] - b[0]) / l1 * k, b[1] + (a[1] - b[1]) / l1 * k], q = [b[0] + (c[0] - b[0]) / l2 * k, b[1] + (c[1] - b[1]) / l2 * k];
    for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); }
  });
  return out;
}
// an island's natural outline: an oval that wanders (seed picks how), n points round it
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, wob = 0.07, n = 96): Pt[] {
  return Array.from({ length:n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + wob * (Math.sin(a * 2 + seed) + 0.7 * Math.sin(a * 3 + seed * 2.3) + 0.45 * Math.sin(a * 5 + seed * 4.1) + 0.3 * Math.sin(a * 9 + seed * 1.7));
    // (squared off a little, so an island fills its place)
    const c = Math.cos(a), s = Math.sin(a), q = 1 / (Math.abs(c) ** 2.8 + Math.abs(s) ** 2.8) ** (1 / 2.8);
    return [cx + rx * c * q * k, cy + ry * s * q * k]; });
}
export function inside(poly: Pt[], x: number, y: number) {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) on = !on; }
  return on;
}
// how far a point inside an outline is from its edge
export function edgeDist(poly: Pt[], x: number, y: number) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y)); }
  return best;
}
// the points of an inner outline seen from c in the directions of an outer one's points: a ring to match it, point for point
export function offsetTo(outer: Pt[], inner: Pt[], c: Pt): Pt[] {
  return outer.map(([x, y]) => { const dx = x - c[0], dy = y - c[1]; let best = Infinity;
    for (let i = 0, j = inner.length - 1; i < inner.length; j = i++) { const [ax, ay] = inner[j], ex = inner[i][0] - ax, ey = inner[i][1] - ay, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue;
      const t = ((ax - c[0]) * ey - (ay - c[1]) * ex) / det, u = ((ax - c[0]) * dy - (ay - c[1]) * dx) / det; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && t < best) best = t; }
    return best < Infinity ? [c[0] + dx * best, c[1] + dy * best] : [x, y]; });
}
// the distance from every cell of a grid of metres to the nearest land, exactly (a parabola pass each way)
export function shoreMap(x0: number, y0: number, w: number, h: number) {
  const INF = 1e9, d = new Float32Array(w * h).fill(INF);
  for (let j = 0; j < h; j++) { const y = y0 + j + 0.5, row = j * w;
    if (y < SHORE_Y) { d.fill(0, row, row + w); continue; }
    for (const poly of LAND) { const xs: number[] = [];
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) { const [xi, yi] = poly[i], [xk, yk] = poly[k]; if (yi > y !== yk > y) xs.push((xk - xi) * (y - yi) / (yk - yi) + xi); }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) d.fill(0, row + Math.max(0, Math.min(w, Math.round(xs[q] - x0))), row + Math.max(0, Math.min(w, Math.round(xs[q + 1] - x0)))); }
  }
  const pass = (n: number, get: (i: number) => number, set: (i: number, v: number) => void, f: Float32Array, v: Int32Array, z: Float32Array) => {
    for (let i = 0; i < n; i++) f[i] = get(i);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s = 0; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; set(q, (q - p) * (q - p) + f[p]); }
  };
  const N = Math.max(w, h), f = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1);
  for (let i = 0; i < w; i++) pass(h, j => d[j * w + i], (j, q) => { d[j * w + i] = q; }, f, v, z);
  for (let j = 0; j < h; j++) pass(w, i => d[j * w + i], (i, q) => { d[j * w + i] = q; }, f, v, z);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}
