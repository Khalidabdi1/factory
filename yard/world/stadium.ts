import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { painted, wearing } from '../kernel/paint';
import { glint, lampLight } from '../kernel/light';
import { PITCH, POINT } from '../isles';
import { SEA_Z } from '../layout';
import { beam } from '../models/works';
import { flat, lcg, shoreline, spectator } from './isle';
import { tree } from './ground';

// ---- Harbour Point, Newhaven's football ground ----
// After Zaha Hadid Architects' Al Janoub Stadium in Al Wakrah: a white shell pleated like the hulls of upturned dhows, two
// long arches carrying it over the pitch, an opening between them the shape of a lens, a beam down the middle of that, and
// a sail of folded fabric that runs out from the beam on cables to close it. The pleats come out to a zigzag of eaves that
// hangs well over the walls; under it the walls lean outward, dark glass behind a bronze lattice; and the whole of it
// stands on a planted podium with arched openings along the water. At three quarters of the size of the real one, since
// Harbour Point is no bigger. Inside is a bowl of two tiers. Opened, the near half of the shell is left as its ridges.
const [CX, CY] = PITCH.c, { hw:HW, hd:HD, z:PZ, run:RUN, stand:ST } = PITCH, NC = 7, NX = 16, NY = 11;
// a ring of the bowl: 0 at its foot by the pitch, 1 at its top; points round it from the middle of the east side, y down
type P2 = [number, number];
export const ringAt = (k: number): P2[] => { const w = HW + RUN + ST * k, d = HD + RUN + ST * k, r = 10 + 42 * k, out: P2[] = [], edge = (ax: number, ay: number, bx: number, by: number, n: number) => { for (let i = 0; i < n; i++) out.push([CX + ax + (bx - ax) * i / n, CY + ay + (by - ay) * i / n]); }, arc = (cx: number, cy: number, a: number) => { for (let i = 0; i < NC; i++) { const t = a + i / NC * Math.PI / 2; out.push([CX + cx + r * Math.cos(t), CY + cy + r * Math.sin(t)]); } };
  edge(w, -(d - r), w, d - r, NY); arc(w - r, d - r, 0); edge(w - r, d, -(w - r), d, NX); arc(-(w - r), d - r, Math.PI / 2); edge(-w, d - r, -w, -(d - r), NY); arc(-(w - r), -(d - r), Math.PI); edge(-(w - r), -d, w - r, -d, NX); arc(w - r, -(d - r), Math.PI * 1.5); return out; };
export const RINGS = 2 * (NX + NY) + 4 * NC;
// which way a stretch of it faces: 1 on the far (north and west) sides, 0 on the near ones
const far = (p: P2) => { const u = -((p[0] - CX) / (HW + 30) + (p[1] - CY) / (HD + 30)); return Math.max(0, Math.min(1, u * 1.6 + 0.35)); };
const rim = (p: P2) => PZ + 18.5 + 4 * far(p);
// the height of the seats k of the way up the bowl
const seatZ = (k: number, p: P2) => k <= 0.42 ? PZ + 1 + 6.6 * k / 0.42 : PZ + 10.4 + (rim(p) - PZ - 10.4) * (k - 0.47) / 0.53;
export function standCrowd(q: number) {   // a quarter of the crowd (by the way round), so a wave can go round it
  const p = new Part(), r = lcg(1966 + q), nR = 21;
  for (let j = 0; j < nR; j++) { const k = j < 9 ? 0.42 * (j + 0.6) / 9 : 0.47 + 0.53 * (j - 9 + 0.6) / 12, ring = ringAt(k); for (let i = Math.floor(RINGS * q / 8); i < Math.floor(RINGS * (q + 1) / 8); i++) { const a = ring[i], b = ring[(i + 1) % RINGS], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 1.35); for (let u = 0; u < n; u++) { if (r() > 0.74) continue; const f = (u + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; spectator(p, x, y, seatZ(k, [x, y]) + 0.05, r() < (x < CX ? 0.62 : 0.3), 0.95); } } }
  return p.build('standCrowd');
}

// ---- the shell ----
// Half of it at a time (h: 1 the south half, -1 the north). t runs along the arch from the west end to the east, k from the
// arch (0) down and out to the eaves (1); lay is how far a point lies toward the fold between two pleats.
const EA = 98, EB = 70, XA = 88, PLEATS = 17, POD = 6.5;
type P3 = [number, number, number];
export const oval = (a: number, b: number, t: number): P2 => { const c = Math.cos(t), q = Math.sin(t); return [CX + a * Math.sign(c) * Math.abs(c) ** 0.833, CY + b * Math.sign(q) * Math.abs(q) ** 0.833]; };
export const archY = (x: number) => 0.7 + 29 * Math.max(0, 1 - (Math.abs(x) / 60) ** 2.4), archZ = (x: number) => 28 + 26 * Math.cos(Math.PI / 2 * Math.min(1, Math.abs(x) / 97)) ** 0.85;
const eaveZ = (a: number) => 25 + 5.5 * Math.cos(2 * a) ** 2;
const skin = (h: number, t: number, k: number, lay: number): P3 => { const xi = (2 * t - 1) * XA, a = Math.PI * (1 - t), [ox, oy] = oval(EA, EB * h, a), q = k * (1 - 0.055 * lay), ze = eaveZ(a) - 0.6 * lay, zi = archZ(xi), x = CX + xi + (ox - CX - xi) * q, y = CY + h * archY(xi) + (oy - CY - h * archY(xi)) * q; return [x, y, ze + (zi - ze) * (1 - k ** 2.5) - lay * 5.2 * k ** 0.8]; };
const mix = (a: P3, b: P3, f: number): P3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const FOLD = 0.68, KS = [0, 0.1, 0.22, 0.34, 0.46, 0.58, 0.68, 0.77, 0.85, 0.92, 1];
function shell(p: Part, h: number, from: number, to: number) {
  for (let i = from; i < to; i++) { const t0 = i / PLEATS, tv = (i + FOLD) / PLEATS, t1 = (i + 1) / PLEATS, up = 0.18;
    for (let j = 0; j < KS.length - 1; j++) { const k = KS[j], m = KS[j + 1], a = skin(h, t0, k, 0), b = skin(h, t0, m, 0), c = skin(h, tv, k, 1), d = skin(h, tv, m, 1), e = skin(h, t1, k, 0), f = skin(h, t1, m, 0);
      p.poly('snow', [W(...a), W(...b), W(...d), W(...c)]).poly('body', [W(...c), W(...d), W(...f), W(...e)]);
      p.seg('line', W(a[0], a[1], a[2] + up), W(b[0], b[1], b[2] + up)).seg('line', W(c[0], c[1], c[2] + up), W(d[0], d[1], d[2] + up));
      // the panels of the broad side, and the slit of glass in the narrow one
      for (const u of [0.25, 0.5, 0.75]) { const q = mix(a, c, u), r = mix(b, d, u); p.seg('detail', W(q[0], q[1], q[2] + up), W(r[0], r[1], r[2] + up)); } { const q = mix(b, d, 0.04), r = mix(b, d, 0.96); if (j % 2) p.seg('detail', W(q[0], q[1], q[2] + up), W(r[0], r[1], r[2] + up)); }
      if (j > 2 && j < 9) { const A = mix(c, e, 0.3), B = mix(d, f, 0.3), C = mix(d, f, 0.72), D = mix(c, e, 0.72), w = (v: P3) => W(v[0] + 0.1, v[1] + 0.1, v[2] + 0.22); p.poly('window', [w(A), w(B), w(C), w(D)]).seg('line', w(A), w(B)).seg('line', w(D), w(C)).seg('detail', w(B), w(C)); if (j === 3) p.seg('line', w(A), w(D)); if (j === 8) p.seg('line', w(B), w(C)); } }
    // the lip of the opening: a smooth white collar over the arch, dark inside
    { const lip = (t: number, o: number, z: number) => { const x = (2 * t - 1) * XA; return W(CX + x, CY + h * Math.max(0, archY(x) + o), archZ(x) + z); }; for (const [a, b] of [[t0, tv], [tv, t1]]) { const e = Math.abs(2 * ((a + b) / 2) - 1) * XA > 60 ? 0 : -1.6; p.poly('snow', [lip(a, 2.2, 1.0), lip(b, 2.2, 1.0), lip(b, e, 2.3), lip(a, e, 2.3)]).poly('kob', [lip(a, e, 2.3), lip(b, e, 2.3), lip(b, e, 0.4), lip(a, e, 0.4)]).seg('line', lip(a, 2.2, 1.0), lip(b, 2.2, 1.0)).seg('line', lip(a, e, 2.3), lip(b, e, 2.3)); } }
    // the eaves: a bronze edge, slatted
    for (const [A, B, n] of [[skin(h, t0, 1, 0), skin(h, tv, 1, 1), 9], [skin(h, tv, 1, 1), skin(h, t1, 1, 0), 5]] as [P3, P3, number][]) { p.poly('kob', [W(...A), W(...B), W(B[0], B[1], B[2] - 1.5), W(A[0], A[1], A[2] - 1.5)]).seg('line', W(...A), W(...B)).seg('koline', W(A[0], A[1], A[2] - 1.5), W(B[0], B[1], B[2] - 1.5)); for (let u = 0; u < n; u++) { const q = mix(A, B, u / n); p.seg('koline', W(...q), W(q[0], q[1], q[2] - 1.5)); } }
    // the wall under them, folded with the pleats, leaning out: three storeys of glass behind a lattice, a bronze leg at each ridge
    const wall = (t: number, v: number, lay: number): P3 => { const a = Math.PI * (1 - t), f = 0.85 + 0.11 * v - 0.028 * lay, [x, y] = oval(EA * f, EB * f * h, a); return [x, y, POD + (eaveZ(a) - 2.4 - POD) * v]; };
    for (const [ta, la, tb, lb, n] of [[t0, 0, tv, 1, 4], [tv, 1, t1, 0, 2]]) { const at = (u: number, v: number) => W(...mix(wall(ta, v, la), wall(tb, v, lb), u)), on = (u: number, v: number) => at(u, v).addScalar(0.28); p.poly('window', [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]); for (const v of [0, 0.33, 0.66, 1]) p.seg('line', on(0, v), on(1, v)); for (let u = 0; u < n; u++) for (let v = 0; v < 6; v++) { const a = u / n, b = (u + 1) / n, c = v / 6, d = (v + 1) / 6; p.seg('koline', on(a, c), on(b, d)).seg('koline', on(b, c), on(a, d)); } }
    { const f = wall(t0, 0, -0.5), g = wall(t0, 1, -0.5), f2 = wall(t0 + 0.12 / PLEATS, 0, 0.3), g2 = wall(t0 + 0.05 / PLEATS, 1, 0.2); p.poly('kob', [W(...f), W(...f2), W(...g2), W(...g)]).seg('koline', W(...f), W(...g)).seg('koline', W(...f2), W(...g2)); } }
}
// the shell in two: what stands between the viewer and the pitch, and the rest
export function stadiumShell(near: boolean) { const p = new Part(); if (near) { shell(p, 1, 0, PLEATS); shell(p, -1, 13, PLEATS); } else shell(p, -1, 0, 13); return p.build(near ? 'shellNear' : 'shellFar'); }
// opened: the near half as its ridges, eaves and hoops only
export function stadiumCut() { const p = new Part(); for (const [h, a] of [[1, 0], [-1, 13]]) for (let i = a; i <= PLEATS; i++) { const t = i / PLEATS; for (let j = 0; j < KS.length - 1; j++) p.seg('line', W(...skin(h, t, KS[j], 0)), W(...skin(h, t, KS[j + 1], 0))); if (i < PLEATS) { const v = (i + FOLD) / PLEATS; p.seg('line', W(...skin(h, t, 1, 0)), W(...skin(h, v, 1, 1))).seg('line', W(...skin(h, v, 1, 1)), W(...skin(h, (i + 1) / PLEATS, 1, 0))); for (const k of [0.34, 0.68]) p.seg('detail', W(...skin(h, t, k, 0)), W(...skin(h, (i + 1) / PLEATS, k, 0))); } } return p.build('shellCut'); }
// one side of the sail that closes the opening, unfolded: out from the beam (its hinge) to the arch in a dozen pleats
export function buildSail(h: number) {
  const p = new Part(), nx = 24, nf = 14, at = (i: number, f: number) => { const x = -57 + 114 * i / nx, zb = 50.4, za = archZ(x) + 0.8, q = f / nf; return W(x, h * q * (archY(x) - 1), zb + (za - zb) * q + (f % 2 ? 0.75 : -0.35) - 50); };
  for (let i = 0; i < nx; i++) for (let f = 0; f < nf; f++) p.poly('snow', [at(i, f), at(i + 1, f), at(i + 1, f + 1), at(i, f + 1)]); for (let f = 0; f <= nf; f++) for (let i = 0; i < nx; i++) p.seg(f % 2 ? 'line' : 'detail', at(i, f), at(i + 1, f)); for (let i = 0; i <= nx; i += 2) for (let f = 0; f < nf; f++) p.seg('detail', at(i, f), at(i, f + 1));
  const g = p.build('sail'); g.position.set(CX, 50, CY); return g;
}
// the crowd outside, up on the deck and along the promenade, before a match and after it
export function arrivals() { const p = new Part(), r = lcg(88); for (let i = 0; i < 430; i++) { const t = -0.5 + r() * 3.0, low = r() < 0.3, o = low ? 6.4 + r() * 3 : -7 + r() * 9, [x, y] = oval(EA + o, EB + o * 0.92, t); if (y < 300) continue; spectator(p, x, y, low ? 1 : POD, r() < 0.45, 1.75); } return p.build('arrivals'); }
export function buildStadium() {
  const p = new Part(), T = TOP(0, 0, PZ), G = TOP(0, 0, 1);
  shoreline(p, POINT.shore, 1, { ticks:2.2 }); flat(p, 'sand', [[958, 273.5], [1034, 273.5], [1034, 297], [958, 297]], (x, y) => -0.04 + (y > 280 ? SEA_Z : 0)); { const z = (x: number, y: number) => POINT.z(x, Math.min(y, 291)); flat(p, 'ground', [[1042, 278], [1226, 278], [1226, 293], [1042, 293]], (x, y) => y < 280 ? 0.16 : z(x, 300) + 0.02); }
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
  const f0 = ringAt(0), f1 = ringAt(0.42), f2 = ringAt(0.47), top = ringAt(1), foot = ringAt(0.55);
  for (let i = 0; i < N; i++) { const q = (i + 1) % N, wall = (a: P2, b: P2, za: number, zb: number, z2a: number, z2b: number, k = 'body') => p.poly(k, [W(...a, za), W(...b, zb), W(...b, z2b), W(...a, z2a)]);
    wall(f0[i], f0[q], PZ, PZ, PZ + 1, PZ + 1); p.seg('line', W(...f0[i], PZ + 1), W(...f0[q], PZ + 1)); p.poly('deck', [W(...f1[i], PZ + 7.6), W(...f1[q], PZ + 7.6), W(...f2[q], PZ + 7.6), W(...f2[i], PZ + 7.6)]); wall(f2[i], f2[q], PZ + 7.6, PZ + 7.6, PZ + 10.4, PZ + 10.4, i % 3 === 1 ? 'window' : 'body'); p.seg('line', W(...f2[i], PZ + 10.4), W(...f2[q], PZ + 10.4)).seg('line', W(...f2[i], PZ + 7.6), W(...f2[q], PZ + 7.6));
    p.poly('screen', [W(...f1[i], PZ + 6.7), W(...f1[q], PZ + 6.7), W(...f1[q], PZ + 7.5), W(...f1[i], PZ + 7.5)]).seg('line', W(...f1[i], PZ + 7.55), W(...f1[q], PZ + 7.55));
    if (i % 5 === 2) for (const [k, z] of [[0.6, 2.2], [0.24, 2]]) { const a = ringAt(k), b = ringAt(k + 0.06), A = a[i], B = a[q], za = seatZ(k, A), m = (u: P2, v: P2, f: number): P2 => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f], l = m(A, B, 0.2), r = m(A, B, 0.8), l2 = m(b[i], b[q], 0.2), r2 = m(b[i], b[q], 0.8); p.poly('kob', [W(...l, za + 0.1), W(...r, za + 0.1), W(...r2, za + z), W(...l2, za + z)]).seg('line', W(...l, za + 0.1), W(...l2, za + z)).seg('line', W(...r, za + 0.1), W(...r2, za + z)).seg('line', W(...l2, za + z), W(...r2, za + z)); }
    // the underside of the upper tier, on its rakers (seen when the shell is off)
    const ra = rim(top[i]), rb = rim(top[q]); p.poly('body', [W(...foot[i], POD), W(...foot[q], POD), W(...top[q], rb), W(...top[i], ra)]).seg('line', W(...top[i], ra), W(...top[q], rb)).seg(i % 2 ? 'detail' : 'line', W(...foot[i], POD), W(...top[i], ra)); for (const f of [0.34, 0.67]) { const A = [foot[i][0] + (top[i][0] - foot[i][0]) * f, foot[i][1] + (top[i][1] - foot[i][1]) * f] as P2, B = [foot[q][0] + (top[q][0] - foot[q][0]) * f, foot[q][1] + (top[q][1] - foot[q][1]) * f] as P2; p.seg('detail', W(...A, POD + (ra - POD) * f), W(...B, POD + (rb - POD) * f)); } }
  // the podium: a planted deck the shell stands on, its wall curving down to the promenade, arched openings along the water
  { const edge = (a: number, b: number, t: number): P2 => { const [x, y] = oval(a, b, t); return [x, Math.max(y, 295.6)]; }, n = 96, lo: P2[] = [], hi: P2[] = [], inn: P2[] = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; lo.push(edge(EA + 5.6, EB + 4.6, t)); hi.push(edge(EA + 3.4, EB + 2.4, t)); inn.push(edge(66, 50, t)); }
    for (let i = 0; i < n; i++) { const q = (i + 1) % n; p.poly('body', [W(...lo[i], 1), W(...lo[q], 1), W(...hi[q], POD), W(...hi[i], POD)]).poly('ground', [W(...hi[i], POD), W(...hi[q], POD), W(...inn[q], POD), W(...inn[i], POD)]).seg('line', W(...hi[i], POD), W(...hi[q], POD)).seg('line', W(...lo[i], 1), W(...lo[q], 1)); }
    const wallAt = (t: number, v: number) => { const a = edge(EA + 5.7, EB + 4.7, t), b = edge(EA + 3.5, EB + 2.5, t); return W(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, 1 + (POD - 1) * v + 0.02); };
    for (let q = 0; q < 11; q++) { const c = -0.42 + q * 0.244, w = 0.092, pts: THREE.Vector3[] = []; for (let u = 0; u <= 14; u++) { const f = u / 7 - 1; pts.push(wallAt(c + w * f, 0.86 * (1 - f * f))); } for (let u = 0; u < 14; u++) p.poly('screen', [wallAt(c + w * (u / 7 - 1), 0), wallAt(c + w * ((u + 1) / 7 - 1), 0), pts[u + 1], pts[u]]); for (let u = 0; u < 14; u++) p.seg('line', pts[u], pts[u + 1]); for (let u = 2; u < 13; u += 2) p.seg('koline', pts[u], wallAt(c + w * (u / 7 - 1), 0)); }
    // contour lines on the deck, lamps, trees, and the bands of planting
    for (const f of [1.0, 0.96]) for (let i = 0; i < 150; i++) { if (i % 5 === 4) continue; const t = i / 150 * Math.PI * 2, a = edge(EA * f + 1, EB * f + 1, t), b = edge(EA * f + 1, EB * f + 1, t + Math.PI / 75); if (a[1] > 300) p.seg('detail', W(...a, POD + 0.03), W(...b, POD + 0.03)); }
    for (let i = 0; i < 30; i++) { const t = -0.75 + i * 0.105, [x, y] = edge(EA - 1.5 + (i % 2) * 2, EB - 1.5 + (i % 2) * 2, t); if (i % 3 === 1) { p.box(x - 0.07, y - 0.07, POD, 0.14, 0.14, 4.4).box(x - 0.5, y - 0.16, POD + 4.4, 1, 0.32, 0.22, 'l'); lampLight(x, y, POD + 6, 9); } else tree(p, x, y, 0.62 + (i * 7 % 5) * 0.06, POD); }
    // ticket gates: small folded shells of their own, in fours, and banners on every other mast
    for (let i = 0; i < 9; i++) { const t = -0.3 + i * 0.29, [x, y] = edge(EA - 5.5, EB - 5.5, t), dx = -Math.sin(t), dy = Math.cos(t); for (let q = -1; q <= 1; q++) { const ax = x + dx * q * 2.1, ay = y + dy * q * 2.1, z = POD, L: P3 = [ax - dx, ay - dy, z + 1.9], R: P3 = [ax + dx, ay + dy, z + 1.9], F: P3 = [ax + Math.cos(t) * 1.7, ay + Math.sin(t) * 1.7, z + 3], B: P3 = [ax - Math.cos(t) * 1.5, ay - Math.sin(t) * 1.5, z + 2.3]; p.poly('snow', [W(...L), W(...F), W(...B)]).poly('body', [W(...F), W(...R), W(...B)]); for (const [a, b] of [[L, F], [F, R], [R, B], [B, L], [F, B]]) p.seg('line', W(...a), W(...b)); p.box(ax - 0.12, ay - 0.12, z, 0.24, 0.24, 2.1, 'k'); } }
    // two ramps swinging up from the promenade to the deck
    for (const [t0, t1] of [[0.42, 0.08], [1.92, 2.26]]) { const n = 16, r = (i: number, o: number): P3 => { const f = i / n, t = t0 + (t1 - t0) * f, e = edge(EA + 8.2 - 4 * f + o, EB + 7 - 4 * f + o, t); return [e[0], e[1], 1.05 + (POD - 1) * (f * f * (3 - 2 * f))]; }; for (let i = 0; i < n; i++) { const a = r(i, -1.4), b = r(i + 1, -1.4), c = r(i + 1, 1.4), d = r(i, 1.4); p.poly('deck', [W(...a), W(...b), W(...c), W(...d)]).poly('body', [W(...d), W(...c), W(c[0], c[1], 1), W(d[0], d[1], 1)]).seg('line', W(...a), W(...b)).seg('line', W(...d), W(...c)).seg('line', W(d[0], d[1], d[2] + 1), W(c[0], c[1], c[2] + 1)).seg('detail', W(...d), W(d[0], d[1], d[2] + 1)); } }
    // the promenade along the water: seats, lamps, and flights of steps up to the deck either side of the openings
    for (let i = 0; i < 26; i++) { const t = -0.34 + i * 0.088, [x, y] = edge(EA + 8, EB + 7.4, t); if (i % 4 === 0) { p.box(x - 0.07, y - 0.07, 1, 0.14, 0.14, 4).box(x - 0.4, y - 0.16, 5, 0.8, 0.32, 0.2, 'l'); lampLight(x, y, 6, 8); } else if (i % 4 === 2) p.box(x - 1, y - 0.3, 1, 2, 0.6, 0.45); } }
  // the arches, triangular trusses from end to end; the beam down the middle of the opening; the sail's cables between
  for (const h of [-1, 1]) { const n = 44, at = (i: number, r: number, a: number): P3 => { const x = -XA + 2 * XA * i / n; return [CX + x, CY + h * (archY(x) + r * Math.cos(a)), archZ(x) + 0.6 + r * Math.sin(a)]; }; for (let i = 0; i < n; i++) { const q = [-0.5, Math.PI / 2, Math.PI + 0.5]; for (let k = 0; k < 3; k++) { beam(p, at(i, 1.35, q[k]), at(i + 1, 1.35, q[k]), 0.32, 'n'); p.seg('koline', W(...at(i, 1.35, q[k])), W(...at(i + 1, 1.35, q[(k + 1) % 3]))).seg('koline', W(...at(i, 1.35, q[k])), W(...at(i, 1.35, q[(k + 1) % 3]))); } if (i > 7 && i < n - 8 && i % 2) { const a = at(i, 0.6, -0.9), b = at(i + 1, 0.6, -0.9); p.poly('lamp', [W(a[0], a[1] - h * 0.9, a[2] - 0.4), W(b[0], b[1] - h * 0.9, b[2] - 0.4), W(b[0], b[1] - h * 0.9, b[2] - 1.5), W(a[0], a[1] - h * 0.9, a[2] - 1.5)]).seg('line', W(a[0], a[1] - h * 0.9, a[2] - 1.5), W(b[0], b[1] - h * 0.9, b[2] - 1.5)); } } }
  { const n = 24, z = (i: number, s: number) => 50.2 + s * (0.5 + 2.4 * Math.sin(i / n * Math.PI)), x = (i: number) => CX - 59 + 118 * i / n; for (let i = 0; i < n; i++) { for (const s of [-1, 1]) beam(p, [x(i), CY, z(i, s)], [x(i + 1), CY, z(i + 1, s)], 0.5, 'n'); p.seg('line', W(x(i), CY, z(i, -1)), W(x(i), CY, z(i, 1))).seg('line', W(x(i), CY, z(i, i % 2 ? 1 : -1)), W(x(i + 1), CY, z(i + 1, i % 2 ? -1 : 1))); } for (let i = 1; i < n; i++) for (const h of [-1, 1]) { const X = x(i) - CX; p.seg('detail', W(x(i), CY, 50.2), W(x(i), CY + h * archY(X), archZ(X) + 0.6)); } }
  // the board under the north roof: its frame (the score is the match's own)
  p.box(CX - 13, CY - HD - RUN - 7.4, PZ + 17.6, 26, 0.7, 8.4, 'k'); for (const s of [-1, 1]) p.seg('line', W(CX + s * 11, CY - HD - RUN - 7, PZ + 26), W(CX + s * 11, CY - HD - RUN - 7, PZ + 38));
  // the forecourt in front: paving, gates, kiosks, a striker in bronze, trees, flags
  for (let x = 1056; x < 1214; x += 6) p.draw(G, [x, 284, x, 293], 'detail', 0.02); for (let i = 0; i < 8; i++) { const x = 1078 + i * 15; p.box(x, 294.4, 1, 1.2, 2.4, 1.2, 'k'); }
  for (const [x, s] of [[1066, 'CLUB SHOP'], [1186, 'TICKETS']] as [number, string][]) { p.box(x, 283.4, 0.6, 14, 5, 3.6).box(x - 0.5, 282.9, 4.2, 15, 6, 0.3, 'k'); p.fill2(FRONT(x, 288.42, 4.2), 1, 1.2, 12, 1.6, 'window').rect2(FRONT(x, 288.42, 4.2), 1, 1.2, 12, 1.6, 'line', 0.04).text(FRONT(x, 288.42, 4.2), s, 7, 0.9, 0.8, 'ink', 'middle', 0.05); }
  { const x = CX, y = 286; p.box(x - 1.5, y - 1.5, 0.6, 3, 3, 1.6).box(x - 0.3, y - 0.3, 2.2, 0.3, 0.3, 1.5, 'k').box(x + 0.3, y - 0.2, 2.6, 0.9, 0.3, 0.3, 'k').box(x - 0.4, y - 0.4, 3.6, 0.7, 0.8, 1.3, 'k').cylZ(x, y, 4.9, 0.3, 0.5, 8, 'k').cylZ(x + 1.5, y, 2.4, 0.35, 0.6, 8, 'k'); }
  for (const x of [1050, 1062, 1206, 1218]) tree(p, x, 290, 0.8, 0.8); for (let i = 0; i < 9; i++) { const x = 1094 + i * 10; if (Math.abs(x - CX) < 4) continue; p.seg('line', W(x, 282, 0.4), W(x, 282, 8)); p.fill2(FRONT(x, 282, 8), 0, 0, 1.6, 2.6, i % 2 ? 'kob' : 'body', 0.01); }
  // floodlit: the pitch evenly, the forecourt in pools; the lit rim shows in the water
  lampLight(CX, CY, PZ + 1.5, 66, 6); for (const x of [1080, 1112, 1156, 1190]) lampLight(x, 288, 6, 8); for (let i = -4; i <= 4; i++) glint(CX + i * 19, CY + 70 - i * i * 1.1, 8, 7, 0.55); glint(CX + 96, CY + 10, 8, 7, 0.55);
  return p.build('stadium');
}
// a footballer (local: +x forward), its body and its legs, and a lite one; the ball
export const buildFooter = (tone: 'n' | 'k', keeper = false) => { const s = keeper ? 'yellow' : tone === 'k' ? 'red' : 'sky', q = tone === 'k' ? 'white' : 'navy'; return wearing(tone === 'k' ? { kob:s, body:keeper ? s : q } : { body:s, kob:keeper ? s : q }, () => buildFooter_(tone, keeper)); };
function buildFooter_(tone: 'n' | 'k', keeper = false) {
  const g = new THREE.Group(), a = tone === 'k' ? 'kb' : 'nb', b = keeper ? a : tone === 'k' ? 'nb' : 'kb', p = new Part(); p.box(-0.13, -0.24, 0.92, 0.26, 0.48, 0.56, a).box(-0.13, -0.2, 0.74, 0.26, 0.4, 0.2, b); painted('skin', () => p.cylZ(0, 0, 1.5, 0.12, 0.25, 7, 'nb')); p.box(-0.09, -0.36, 0.92, 0.16, 0.12, 0.5, a).box(-0.09, 0.24, 0.92, 0.16, 0.12, 0.5, a); const body = p.build('body'); g.add(body);
  const legs = [-1, 1].map(s => { const l = new Part(); l.box(-0.08, s * 0.11 - 0.08, -0.78, 0.17, 0.16, 0.78, 'nb').box(-0.09, s * 0.11 - 0.09, -0.78, 0.28, 0.18, 0.1, 'kb'); const o = l.build('leg'); o.position.y = 0.78; g.add(o); return o; }); return { g, legs };
}
export function buildBall() { const p = new Part(); p.geo(new THREE.IcosahedronGeometry(0.2, 1), new THREE.Matrix4(), 'n'); p.geo(new THREE.IcosahedronGeometry(0.11, 0), new THREE.Matrix4().makeTranslation(0.08, 0.1, 0.08), 'k'); return p.build('ball'); }
export function boardFace(home: string, away: string, hs: number, as: number, clock: string) {
  const p = new Part(), F = FRONT(CX - 13, CY - HD - RUN - 6.68, PZ + 26); p.fill2(F, 0.5, 0.5, 25, 7.4, 'glass', 0.02).rect2(F, 0.5, 0.5, 25, 7.4, 'koline', 0.03); p.text(F, home.toUpperCase(), 6.4, 2.6, 1.25, 'ink', 'middle', 0.05).text(F, away.toUpperCase(), 19.6, 2.6, 1.25, 'ink', 'middle', 0.05).text(F, `${hs} – ${as}`, 13, 6, 3.1, 'ink', 'middle', 0.05).text(F, clock, 13, 2.4, 1.2, 'ink', 'middle', 0.05); return p.build('score');
}
