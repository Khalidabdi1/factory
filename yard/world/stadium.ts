import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { glint, lampLight } from '../kernel/light';
import { PITCH, POINT } from '../isles';
import { beam } from '../models/works';
import { flat, lcg, shoreline, spectator } from './isle';
import { tree } from './ground';

// ---- Harbour Point, Newhaven's football ground ----
// A bowl of two tiers round the pitch, higher on the north and west sides, which are roofed; the roof on the north hangs
// by cables from a lattice arch that leans out over it. The south and east sides are open, so the pitch can be seen from
// where the viewer stands. The scoreboard hangs under the north roof. In front, toward the coast road, the forecourt: the
// turnstiles, the club shop, a statue, stalls.
const [CX, CY] = PITCH.c, { hw:HW, hd:HD, z:PZ, run:RUN, stand:ST } = PITCH, NC = 7, NX = 16, NY = 11;
// a ring of the bowl: 0 at its foot by the pitch, 1 at its top; points round it from the middle of the east side, y down
type P2 = [number, number];
export const ringAt = (k: number): P2[] => { const w = HW + RUN + ST * k, d = HD + RUN + ST * k, r = 7 + 23 * k, out: P2[] = [], edge = (ax: number, ay: number, bx: number, by: number, n: number) => { for (let i = 0; i < n; i++) out.push([CX + ax + (bx - ax) * i / n, CY + ay + (by - ay) * i / n]); }, arc = (cx: number, cy: number, a: number) => { for (let i = 0; i < NC; i++) { const t = a + i / NC * Math.PI / 2; out.push([CX + cx + r * Math.cos(t), CY + cy + r * Math.sin(t)]); } };
  edge(w, -(d - r), w, d - r, NY); arc(w - r, d - r, 0); edge(w - r, d, -(w - r), d, NX); arc(-(w - r), d - r, Math.PI / 2); edge(-w, d - r, -w, -(d - r), NY); arc(-(w - r), -(d - r), Math.PI); edge(-(w - r), -d, w - r, -d, NX); arc(w - r, -(d - r), Math.PI * 1.5); return out; };
export const RINGS = 2 * (NX + NY) + 4 * NC;
// which way a stretch of it faces: 1 on the far (north and west) sides, 0 on the near ones
const far = (p: P2) => { const u = -((p[0] - CX) / (HW + 30) + (p[1] - CY) / (HD + 30)); return Math.max(0, Math.min(1, u * 1.6 + 0.35)); };
const rim = (p: P2) => PZ + 15.5 + 9 * far(p);
const TIER = [[0, 0.42, 1.0, 7.6, 9], [0.47, 1, 0, 0, 12]];
// the height of the seats k of the way up the bowl
const seatZ = (k: number, p: P2) => k <= 0.42 ? PZ + 1 + 6.6 * k / 0.42 : PZ + 10.4 + (rim(p) - PZ - 10.4) * (k - 0.47) / 0.53;
export function standCrowd(q: number) {   // a quarter of the crowd (by the way round), so a wave can go round it
  const p = new Part(), r = lcg(1966 + q), nR = 21;
  for (let j = 0; j < nR; j++) { const k = j < 9 ? 0.42 * (j + 0.6) / 9 : 0.47 + 0.53 * (j - 9 + 0.6) / 12, ring = ringAt(k); for (let i = Math.floor(RINGS * q / 8); i < Math.floor(RINGS * (q + 1) / 8); i++) { const a = ring[i], b = ring[(i + 1) % RINGS], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 1.35); for (let u = 0; u < n; u++) { if (r() > 0.74) continue; const f = (u + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; spectator(p, x, y, seatZ(k, [x, y]) + 0.05, r() < (x < CX ? 0.62 : 0.3), 0.95); } } }
  return p.build('standCrowd');
}
export function buildStadium() {
  const p = new Part(), T = TOP(0, 0, PZ), G = TOP(0, 0, 1);
  shoreline(p, POINT.shore, 1, { ticks:2.2 }); { const z = (x: number, y: number) => POINT.z(x, Math.min(y, 291)); flat(p, 'ground', [[1052, 278], [1216, 278], [1216, 293], [1052, 293]], (x, y) => y < 280 ? 0.16 : z(x, 300) + 0.02); }
  // the pitch: mown in stripes, marked out, on its bed; the running track of advertising boards round it
  p.fill2(T, CX - HW - RUN, CY - HD - RUN, 2 * (HW + RUN), 2 * (HD + RUN), 'ground', 0.005); for (let i = 0; i < 14; i++) p.fill2(T, CX - HW + i * HW / 7, CY - HD, HW / 7, 2 * HD, i % 2 ? 'grass' : 'sand', 0.01);
  const L = (s: number[]) => p.draw(T, s.map((v, i) => v + (i % 2 ? CY : CX)), 'line', 0.03), R = (x: number, y: number, w: number, h: number) => L([x, y, x + w, y, x + w, y, x + w, y + h, x + w, y + h, x, y + h, x, y + h, x, y]), A = (cx: number, cy: number, r: number, a: number, b: number, n = 20) => { const s: number[] = []; for (let i = 0; i < n; i++) { const t = a + (b - a) * i / n, u = a + (b - a) * (i + 1) / n; s.push(cx + r * Math.cos(t), cy + r * Math.sin(t), cx + r * Math.cos(u), cy + r * Math.sin(u)); } L(s); };
  R(-HW, -HD, 2 * HW, 2 * HD); L([0, -HD, 0, HD]); A(0, 0, 9.15, 0, Math.PI * 2, 40); A(0, 0, 0.3, 0, Math.PI * 2, 8); for (const s of [-1, 1]) { R(s > 0 ? HW - 16.5 : -HW, -20.16, 16.5, 40.32); R(s > 0 ? HW - 5.5 : -HW, -9.16, 5.5, 18.32); const a = Math.acos(5.5 / 9.15); A(s * (HW - 11), 0, 9.15, s > 0 ? Math.PI - a : -a, s > 0 ? Math.PI + a : a, 12); A(s * (HW - 11), 0, 0.3, 0, Math.PI * 2, 8); for (const t of [-1, 1]) { A(s * HW, t * HD, 1, s > 0 ? (t > 0 ? Math.PI : Math.PI / 2) : t > 0 ? -Math.PI / 2 : 0, s > 0 ? (t > 0 ? Math.PI * 1.5 : Math.PI) : t > 0 ? 0 : Math.PI / 2, 5); const x = CX + s * HW, y = CY + t * HD; p.seg('line', W(x, y, PZ), W(x, y, PZ + 1.5)).poly('kob', [W(x, y, PZ + 1.5), W(x + 0.5, y, PZ + 1.35), W(x, y, PZ + 1.15)]); }
    // the goals, their nets
    const gx = CX + s * HW, b = gx + s * 2; for (const y of [CY - 3.66, CY + 3.66]) { p.box(gx - 0.06, y - 0.06, PZ, 0.12, 0.12, 2.44, 'n').seg('line', W(gx, y, PZ + 2.44), W(b, y, PZ)); } p.box(gx - 0.06, CY - 3.72, PZ + 2.38, 0.12, 7.44, 0.12, 'n'); for (let i = 1; i < 12; i++) { const y = CY - 3.66 + i * 0.61; p.seg('detail', W(gx, y, PZ + 2.4), W(b, y, PZ)); } for (let i = 0; i < 5; i++) { const f = i / 5; p.seg('detail', W(gx + (b - gx) * f, CY - 3.66, PZ + 2.4 * (1 - f)), W(gx + (b - gx) * f, CY + 3.66, PZ + 2.4 * (1 - f))); } }
  const ADS = ['NEWHAVEN MOTORS', 'CORNER MARKET', 'GULL BAY', 'CAR WORKS', 'PLOUGH INN', 'RAVEN BECK WATER']; { const y = CY - HD - 4.2, x0 = CX - HW; for (let i = 0; i < 6; i++) { p.box(x0 + i * HW / 3, y - 0.15, PZ, HW / 3 - 0.3, 0.15, 1, i % 2 ? 'k' : 'n'); p.text(FRONT(x0 + i * HW / 3, y, PZ + 1), ADS[i], HW / 6, 0.74, 0.62, i % 2 ? 'paint' : 'ink', 'middle', 0.02); } const x = CX - HW - 4.2; for (let i = 0; i < 4; i++) { p.box(x - 0.15, CY - HD + i * HD / 2, PZ, 0.15, HD / 2 - 0.3, 1, i % 2 ? 'n' : 'k'); p.text(SIDE(x, CY - HD + (i + 1) * HD / 2 - 0.3, PZ + 1), ADS[(i + 2) % 6], HD / 4, 0.74, 0.62, i % 2 ? 'ink' : 'paint', 'middle', 0.02); } }
  for (const s of [-1, 1]) { const x = CX + s * 14 - 4; p.box(x, CY - HD - 3.6, PZ, 8, 1.6, 0.4).box(x, CY - HD - 3.6, PZ + 2, 8, 1.8, 0.12, 'k').box(x, CY - HD - 3.6, PZ, 8, 0.12, 2); }
  // the bowl
  const N = RINGS, rows = (k0: number, k1: number, n: number) => { for (let j = 0; j < n; j++) { const a = ringAt(k0 + (k1 - k0) * j / n), b = ringAt(k0 + (k1 - k0) * (j + 1) / n); for (let i = 0; i < N; i++) { const q = (i + 1) % N, za = (P: P2, kk: number) => seatZ(kk, P), ka = k0 + (k1 - k0) * j / n, kb = k0 + (k1 - k0) * (j + 1) / n; p.poly('deck', [W(...a[i], za(a[i], ka)), W(...a[q], za(a[q], ka)), W(...b[q], za(b[q], kb)), W(...b[i], za(b[i], kb))]); p.seg(j === n - 1 ? 'line' : 'detail', W(...b[i], za(b[i], kb) + 0.02), W(...b[q], za(b[q], kb) + 0.02)); if (i % 5 === 0) p.seg('line', W(...a[i], za(a[i], ka) + 0.03), W(...b[i], za(b[i], kb) + 0.03)); } } };
  rows(0, 0.42, 9); rows(0.47, 1, 12);
  const f0 = ringAt(0), f1 = ringAt(0.42), f2 = ringAt(0.47), top = ringAt(1), out = ringAt(1.06);
  for (let i = 0; i < N; i++) { const q = (i + 1) % N, wall = (a: P2, b: P2, za: number, zb: number, z2a: number, z2b: number, k = 'body') => p.poly(k, [W(...a, za), W(...b, zb), W(...b, z2b), W(...a, z2a)]);
    wall(f0[i], f0[q], PZ, PZ, PZ + 1, PZ + 1); p.seg('line', W(...f0[i], PZ + 1), W(...f0[q], PZ + 1)); p.poly('deck', [W(...f1[i], PZ + 7.6), W(...f1[q], PZ + 7.6), W(...f2[q], PZ + 7.6), W(...f2[i], PZ + 7.6)]); wall(f2[i], f2[q], PZ + 7.6, PZ + 7.6, PZ + 10.4, PZ + 10.4, i % 3 === 1 ? 'window' : 'body'); p.seg('line', W(...f2[i], PZ + 10.4), W(...f2[q], PZ + 10.4)).seg('line', W(...f2[i], PZ + 7.6), W(...f2[q], PZ + 7.6));
    // the outside: a glazed foot, fins up to the rim
    const ra = rim(top[i]), rb = rim(top[q]); p.poly('deck', [W(...top[i], ra), W(...top[q], rb), W(...out[q], rb), W(...out[i], ra)]); wall(out[i], out[q], 1, 1, 5.4, 5.4, 'window'); wall(out[i], out[q], 5.4, 5.4, ra, rb); p.seg('line', W(...out[i], ra), W(...out[q], rb)).seg('line', W(...top[i], ra), W(...top[q], rb)).seg('line', W(...out[i], 5.4), W(...out[q], 5.4)); for (let u = 0; u < 3; u++) { const f = u / 3, x = out[i][0] + (out[q][0] - out[i][0]) * f, y = out[i][1] + (out[q][1] - out[i][1]) * f; p.seg(u ? 'detail' : 'line', W(x, y, 1), W(x, y, ra + (rb - ra) * f)); }
    // the roof, where there is one: a sheet from over the rim in toward the pitch, on props, its edge a line of lights
    const w = far(top[i]), w2 = far(top[q]); if (w > 0.62 && w2 > 0.62) { const ed = ringAt(0.24), za = ra + 7, zb = rb + 7, ia = za - 1.6, ib = zb - 1.6; p.poly('deck', [W(...out[i], za), W(...out[q], zb), W(...ed[q], ib), W(...ed[i], ia)]).seg('line', W(...ed[i], ia), W(...ed[q], ib)).seg('line', W(...out[i], za), W(...out[q], zb)).seg('detail', W(...out[i], za + 0.03), W(...ed[i], ia + 0.03)); p.poly('lamp', [W(...ed[i], ia), W(...ed[q], ib), W(...ed[q], ib - 0.8), W(...ed[i], ia - 0.8)]).seg('line', W(...ed[i], ia - 0.8), W(...ed[q], ib - 0.8)); p.seg('line', W(...out[i], ra), W(...out[i], za)); if (i % 2) p.seg('line', W(...top[i], ra), W(...out[i], za)); } }
  // the arch: a lattice of four chords from one end of the north stand to the other, leaning back, the roof hung from it
  { const x0 = CX - 88, x1 = CX + 88, y0 = CY - HD - RUN - ST - 7, H = 62, lean = -16, n = 40, at = (i: number, r: number, a: number): [number, number, number] => { const t = i / n * Math.PI, c = Math.cos(t), s = Math.sin(t); return [(x0 + x1) / 2 - (x1 - x0) / 2 * c - r * Math.cos(a) * c, y0 + lean * s + r * Math.sin(a), 1 + H * s + r * Math.cos(a) * s]; };
    for (let i = 0; i < n; i++) { const e = 1.7 * Math.min(1, 0.35 + Math.sin((i + 0.5) / n * Math.PI)); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5, b = (k + 1) / 3 * Math.PI * 2 + 0.5; beam(p, at(i, e, a), at(i + 1, e, a), 0.34, 'k'); p.seg('koline', W(...at(i, e, a)), W(...at(i + 1, e, b))).seg('koline', W(...at(i, e, a)), W(...at(i, e, b))); } }
    const ed = ringAt(0.24), i0 = 2 * NC + NX + 2 * NY + NC; for (let i = 1; i < NX; i++) { const q = ed[i0 + i], z = rim(ringAt(1)[i0 + i]) + 5.4, f = (q[0] - x0) / (x1 - x0), t = Math.acos(1 - 2 * f) / Math.PI * n; p.seg('detail', W(...q, z), W(...at(t, 0, 0))); } for (const x of [x0, x1]) p.box(x - 3, y0 - 3, 0.4, 6, 6, 1.8); }
  // the board under the north roof: its frame (the score is the match's own)
  p.box(CX - 13, CY - HD - RUN - 7.4, PZ + 17.6, 26, 0.7, 8.4, 'k'); for (const s of [-1, 1]) p.seg('line', W(CX + s * 11, CY - HD - RUN - 7, PZ + 26), W(CX + s * 11, CY - HD - RUN - 7, PZ + 29.6));
  // the forecourt in front: paving, gates, kiosks, a striker in bronze, trees, flags
  for (let x = 1056; x < 1214; x += 6) p.draw(G, [x, 284, x, 293], 'detail', 0.02); for (let i = 0; i < 8; i++) { const x = 1078 + i * 15; p.box(x, 294.4, 1, 1.2, 2.4, 1.2, 'k'); }
  for (const [x, s] of [[1066, 'CLUB SHOP'], [1186, 'TICKETS']] as [number, string][]) { p.box(x, 283.4, 0.6, 14, 5, 3.6).box(x - 0.5, 282.9, 4.2, 15, 6, 0.3, 'k'); p.fill2(FRONT(x, 288.42, 4.2), 1, 1.2, 12, 1.6, 'window').rect2(FRONT(x, 288.42, 4.2), 1, 1.2, 12, 1.6, 'line', 0.04).text(FRONT(x, 288.42, 4.2), s, 7, 0.9, 0.8, 'ink', 'middle', 0.05); }
  { const x = CX, y = 286; p.box(x - 1.5, y - 1.5, 0.6, 3, 3, 1.6).box(x - 0.3, y - 0.3, 2.2, 0.3, 0.3, 1.5, 'k').box(x + 0.3, y - 0.2, 2.6, 0.9, 0.3, 0.3, 'k').box(x - 0.4, y - 0.4, 3.6, 0.7, 0.8, 1.3, 'k').cylZ(x, y, 4.9, 0.3, 0.5, 8, 'k').cylZ(x + 1.5, y, 2.4, 0.35, 0.6, 8, 'k'); }
  for (const x of [1050, 1062, 1206, 1218]) tree(p, x, 290, 0.8, 0.8); for (let i = 0; i < 9; i++) { const x = 1094 + i * 10; if (Math.abs(x - CX) < 4) continue; p.seg('line', W(x, 282, 0.4), W(x, 282, 8)); p.fill2(FRONT(x, 282, 8), 0, 0, 1.6, 2.6, i % 2 ? 'kob' : 'body', 0.01); }
  // floodlit: the pitch evenly, the forecourt in pools; the lit rim shows in the water
  lampLight(CX, CY, PZ + 1.5, 66, 6); for (const x of [1080, 1112, 1156, 1190]) lampLight(x, 288, 6, 8); glint(CX + 60, CY + 60, 4, 9, 0.7); glint(CX - 20, CY + 66, 4, 9, 0.7); glint(CX + 86, CY + 20, 4, 6, 0.6);
  return p.build('stadium');
}
// a footballer (local: +x forward), its body and its legs, and a lite one; the ball
export function buildFooter(tone: 'n' | 'k', keeper = false) {
  const g = new THREE.Group(), a = tone === 'k' ? 'kb' : 'nb', b = keeper ? a : tone === 'k' ? 'nb' : 'kb', p = new Part(); p.box(-0.13, -0.24, 0.92, 0.26, 0.48, 0.56, a).box(-0.13, -0.2, 0.74, 0.26, 0.4, 0.2, b).cylZ(0, 0, 1.5, 0.12, 0.25, 7, 'nb').box(-0.09, -0.36, 0.92, 0.16, 0.12, 0.5, a).box(-0.09, 0.24, 0.92, 0.16, 0.12, 0.5, a); const body = p.build('body'); g.add(body);
  const legs = [-1, 1].map(s => { const l = new Part(); l.box(-0.08, s * 0.11 - 0.08, -0.78, 0.17, 0.16, 0.78, 'nb').box(-0.09, s * 0.11 - 0.09, -0.78, 0.28, 0.18, 0.1, 'kb'); const o = l.build('leg'); o.position.y = 0.78; g.add(o); return o; }); return { g, legs };
}
export function buildBall() { const p = new Part(); p.geo(new THREE.IcosahedronGeometry(0.2, 1), new THREE.Matrix4(), 'n'); p.geo(new THREE.IcosahedronGeometry(0.11, 0), new THREE.Matrix4().makeTranslation(0.08, 0.1, 0.08), 'k'); return p.build('ball'); }
export function boardFace(home: string, away: string, hs: number, as: number, clock: string) {
  const p = new Part(), F = FRONT(CX - 13, CY - HD - RUN - 6.68, PZ + 26); p.fill2(F, 0.5, 0.5, 25, 7.4, 'glass', 0.02).rect2(F, 0.5, 0.5, 25, 7.4, 'koline', 0.03); p.text(F, home.toUpperCase(), 6.4, 2.6, 1.25, 'ink', 'middle', 0.05).text(F, away.toUpperCase(), 19.6, 2.6, 1.25, 'ink', 'middle', 0.05).text(F, `${hs} – ${as}`, 13, 6, 3.1, 'ink', 'middle', 0.05).text(F, clock, 13, 2.4, 1.2, 'ink', 'middle', 0.05); return p.build('score');
}
