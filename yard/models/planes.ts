import * as THREE from 'three';
import { W } from '../kernel/iso';
import { Part } from '../kernel/part';

// ---- the airliners ----
// Nose to +x, wheels at z 0, the middle of the main wheels at the origin. Two kinds: a slim twin with long upswept wings,
// and a flying wing, all of it one curved body, for those who have been told what the future looks like.
type P3 = [number, number, number];
const at = (v: P3) => W(...v);
function skin(p: Part, G: P3[][], k: (i: number, j: number) => string, line: (i: number, j: number) => string | null, ring: (i: number) => string | null) { const n = G.length - 1, m = G[0].length - 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { p.poly(k(i, j), [at(G[i][j]), at(G[i + 1][j]), at(G[i + 1][j + 1]), at(G[i][j + 1])]); const l = line(i, j); if (l) p.seg(l, at(G[i][j]), at(G[i + 1][j])); const r = ring(i); if (r) p.seg(r, at(G[i][j]), at(G[i][j + 1])); } }
const slab = (p: Part, q: P3[], t: number, k = 'n') => p.extrude(q, [0, 0, t], k);
function gear(p: Part, xs: number[][]) { for (const [x, y] of xs) { p.box(x - 0.12, y - 0.12, 0.5, 0.24, 0.24, 2.2, 'kb'); p.cylY(x, y - 0.5, 0.55, 0.55, 1, 10, 'k'); } }
export function buildTwin(tail: 'k' | 'n') {
  const p = new Part(), n = 26, m = 16, X0 = -18.5, X1 = 17, R = 1.95, C = 3.7, prof = (t: number) => { const nose = Math.min(1, (1 - t) / 0.13), aft = Math.min(1, t / 0.34); return { r:Math.min(Math.sqrt(1 - (1 - nose) ** 2.2), 0.12 + 0.88 * Math.sin(Math.PI / 2 * aft) ** 0.85) * R, z:C + 1.25 * (1 - aft) ** 1.6 - 0.45 * (1 - nose) ** 2 }; };
  const G = Array.from({ length:n + 1 }, (_, i) => { const t = i / n, { r, z } = prof(t); return Array.from({ length:m + 1 }, (_, j) => { const a = j / m * Math.PI * 2 + Math.PI / 2; return [X0 + (X1 - X0) * t, r * Math.cos(a), z + r * Math.sin(a)] as P3; }); });
  skin(p, G, (i, j) => (j === 3 || j === 12) && i > 6 && i < 23 ? 'window' : i >= 23 && i < 25 && (j < 3 || j > 12) ? 'glass' : 'snow', (i, j) => (j === 3 || j === 4 || j === 12 || j === 13) && i > 6 && i < 23 ? 'line' : null, i => i === 0 || i === 23 ? 'line' : null); for (const j of [2, 6, 10, 14]) for (let i = 0; i < n; i++) p.seg('line', at(G[i][j]), at(G[i + 1][j]));
  for (const s of [-1, 1]) { slab(p, [[3.6, s * 1.2, 2.7], [-3.2, s * 1.2, 2.7], [-6.2, s * 12, 3.6], [-7.2, s * 16.2, 4.3], [-5.9, s * 16.2, 4.3], [-2.6, s * 9, 3.4]], 0.32); p.extrude([[-7.2, s * 16.2, 4.3], [-5.9, s * 16.2, 4.3], [-7.2, s * 17.1, 6.6], [-7.9, s * 17.1, 6.6]], [0, 0.1 * s, 0], tail); slab(p, [[-14.2, s * 0.4, 5.2], [-17, s * 0.4, 5.2], [-18.6, s * 6, 5.7], [-17.6, s * 6, 5.7]], 0.2);
    { const y = s * 5.6, E: P3[] = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; E.push([-1.6, y + 1.1 * Math.cos(a), 1.85 + 1.1 * Math.sin(a)]); } p.extrude(E, [4.6, 0, 0], 'n', { seams:false }); p.extrude(E.map(([x, a, b]) => [x - 1.4, y + (a - y) * 0.6, 1.85 + (b - 1.85) * 0.6]), [1.4, 0, 0], 'k', { seams:false }); p.poly('kob', E.map(([, a, b]) => W(3.02, y + (a - y) * 0.82, 1.85 + (b - 1.85) * 0.82))); } }
  p.extrude([[-13, -0.16, 5.4], [-18, -0.16, 5.9], [-20.4, -0.16, 11.2], [-18, -0.16, 11.2]], [0, 0.32, 0], tail); gear(p, [[0, 2.6], [0, -2.6], [-1.2, 2.6], [-1.2, -2.6], [13.2, 0]]); p.box(14.6, -0.5, 1.9, 0.12, 1, 0.24, 'l').box(-20, -0.1, 11.2, 0.3, 0.2, 0.2, 'l'); for (const s of [-1, 1]) p.box(-6.6, s * 16.2 - 0.15, 4.7, 0.4, 0.3, 0.2, 'l'); return p.build('twin');
}
export function buildWing(tail: 'k' | 'n') {
  const p = new Part(), nx = 14, ny = 34, S = 19.5, le = (u: number) => 15 - 21 * u ** 0.82 - 1.6 * u, te = (u: number) => -13 + 6.4 * Math.sin(Math.PI * Math.min(1, u * 1.35)) * (1 - u) - 0.4 * u ** 3 * 6, th = (u: number) => 2.15 * (1 - u) ** 2.1 + 0.22, zc = (u: number) => 3 + 1.9 * u ** 2.6;
  const G = (sg: number) => Array.from({ length:ny + 1 }, (_, i) => { const y = i / ny * 2 - 1, u = Math.abs(y), a = le(u), b = te(u); return Array.from({ length:nx + 1 }, (_, j) => { const f = j / nx, h = th(u) * Math.sin(Math.PI * f ** 0.72) ** 0.8; return [a + (b - a) * f, y * S, zc(u) + (sg > 0 ? h * 1.35 : -h * 0.75)] as P3; }); });
  const T = G(1), B = G(-1); skin(p, T, (i, j) => j === 1 && Math.abs(i - ny / 2 + 0.5) < 5 ? 'window' : 'snow', (i, j) => j === 0 || j === nx - 1 ? 'line' : null, i => i % 4 === 1 ? 'detail' : null); skin(p, B, () => 'body', () => null, () => null); for (let i = 0; i < ny; i++) p.seg('line', at(T[i][nx]), at(T[i + 1][nx])); for (const j of [1, 2]) for (let i = ny / 2 - 5; i < ny / 2 + 5; i++) p.seg('line', at(T[i][j]), at(T[i + 1][j]));
  for (const s of [-1, 1]) { p.extrude([[-7.6, s * S, zc(1)], [-5.4, s * S, zc(1)], [-7.4, s * (S + 0.6), zc(1) + 3.4], [-8.4, s * (S + 0.6), zc(1) + 3.4]], [0, 0.12, 0], tail); const E: P3[] = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; E.push([-11.5, s * 3.2 + 1.25 * Math.cos(a), 6 + 1.05 * Math.sin(a)]); } p.extrude(E, [4.4, 0, 0], tail, { seams:false }); p.poly('glass', E.map(([, a, b]) => W(-7.05, a, b))); }
  gear(p, [[-1, 3.2], [-1, -3.2], [-2.4, 3.2], [-2.4, -3.2], [10.4, 0]]); p.box(13.6, -0.5, 2.7, 0.12, 1, 0.24, 'l'); for (const s of [-1, 1]) p.box(-6.6, s * S - 0.15, zc(1) + 0.4, 0.4, 0.3, 0.2, 'l'); return p.build('wing');
}
export function buildTug() { const p = new Part(); p.box(-1.3, -0.8, 0.3, 2.6, 1.6, 0.7, 'k').box(-0.2, -0.7, 1, 1, 1.4, 0.8, 'g'); for (let i = 0; i < 3; i++) { const x = -4.4 - i * 2.9; p.box(x, -0.75, 0.35, 2.3, 1.5, 0.15, 'k').box(x + 0.2, -0.6, 0.5, 1.9, 1.2, 0.5 + (i % 2) * 0.35); p.seg('koline', W(x + 2.3, 0, 0.42), W(x + 2.9, 0, 0.42)); } return p.build('tug'); }
