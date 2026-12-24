import { blob, edgeDist, inside, rectPoly, roundPoly, type Pt } from './shore';

// ---- the islands ----
// Plain arithmetic, no scene: where each piece of new land south of the coast lies, its outline, and how high it stands
// at a point (layout's zAt reads it, so people walk on it). The builders in world/ draw it, the sims in sim/ live on it.
//
//   Harbour Point   x 1026–1242, y 284–446    made land off the coast road: the football ground
//   Isola Romana    x 1030–1306, y 450–772    the Colosseum on its terrace, the forum, the harbour on the south side; the
//                                             aqueduct comes over the strait to it from Harrow Ridge, along x 1254
//   Desert Isle     x 1336–1780, y 462–806    the pyramids and the Sphinx
//   Castle Rock     x 1946–2086, y 306–424    the castle, by its causeway from the coast road
//   Temple Rock     x 2140–2404, y 300–478    the acropolis
//   Ember Isle      x 1812–2412, y 524–892    the volcano, the snow and the pistes on its shoulder, the village
//   Rosemarch       x  742– 976, y 468–806    two castles and the field their armies fight over
export type Isle = { name: string, shore: Pt[], z: (x: number, y: number) => number, box: number[] };
const ss = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const boxOf = (p: Pt[]) => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))];
export const ISLES: Isle[] = [];
const isle = (name: string, shore: Pt[], z: Isle['z']) => { const o = { name, shore, z, box:boxOf(shore) }; ISLES.push(o); return o; };
// the height of the islands at a point, and undefined out at sea
export const isleZ = (x: number, y: number) => { for (const i of ISLES) { const b = i.box; if (x > b[0] && x < b[1] && y > b[2] && y < b[3] && inside(i.shore, x, y)) return i.z(x, y); } return undefined; };
// a terrace: flat at z1 inside its outline, a skirt w wide down to z0 round it
const terrace = (poly: Pt[], z0: number, z1: number, w: number) => (x: number, y: number) => inside(poly, x, y) ? z1 : z0 + (z1 - z0) * (1 - Math.min(1, edgeDist(poly, x, y) / w));

// ---- Isola Romana ----
export const ROME = { c:[1148, 578], a:94, b:78, arena:[41.5, 24], z0:1.4, z1:7.4, skirt:9, quay:772,
  top:roundPoly(rectPoly(1042, 1290, 466, 722), 26), steps:[1150, 1186], aqueduct:{ x:1254, y0:206, y1:640, z0:26.5, z1:21 } };
export const ROMA = isle('Isola Romana', roundPoly(rectPoly(1030, 1306, 450, 772), 22), (() => { const t = terrace(ROME.top, ROME.z0, ROME.z1, ROME.skirt);
  // (the great flight of steps goes down through the skirt at an easier slope)
  return (x: number, y: number) => x > ROME.steps[0] && x < ROME.steps[1] && y > 716 && y < 738 ? ROME.z1 - (ROME.z1 - ROME.z0) * Math.max(0, Math.min(1, (y - 720) / 15)) : t(x, y); })());

// ---- the Desert Isle ----
// Three pyramids on the diagonal, as at Giza, each about six tenths of the size of the one it is after: middle, half its
// base, height, courses. The Sphinx lies in its own quarry east of the second, looking east.
export const GIZA = { z:5, pyramids:[{ id:'Great Pyramid', c:[1652, 566], b:70, h:89, n:40 }, { id:'Second Pyramid', c:[1524, 632], b:64, h:87, n:38 }, { id:'Third Pyramid', c:[1424, 704], b:32, h:40, n:20 }],
  sphinx:[1664, 700], pit:[1636, 1694, 686, 714], pitZ:1.6, camp:[1490, 752] };
export const DESERT = isle('Desert Isle', blob(1560, 636, 206, 158, 1.9, 0.045), (() => { let shore: Pt[];
  return (x: number, y: number) => { shore ??= DESERT.shore; const [a, b, c, d] = GIZA.pit; return x > a && x < b && y > c && y < d ? GIZA.pitZ : 0.7 + (GIZA.z - 0.7) * ss(4, 44, edgeDist(shore, x, y)); }; })());

// ---- Castle Rock ----
// A rock off the beach across the road from Millbrook's tiltyard. The curtain wall stands on it (the ward at z), its gate in
// the east wall; a causeway runs out past it from the promenade, and a drawbridge crosses from its end to the gate.
export const CASTLE = { z:5.2, ward:[1974, 2058, 336, 404], wall:9, tower:5.6, gateY:370, bridge:[2066.5, 2086.5], keep:[1990, 2014, 346, 368], way:{ x0:2086, x1:2096, y0:276, y1:380, z:4.6 } };
export const CASTLE_ROCK = isle('Castle Rock', blob(2017, 370, 60, 50, 4.4, 0.05), (() => { const w = CASTLE.ward, t = terrace(rectPoly(w[0] - 8, w[1] + 8, w[2] - 7, w[3] + 7), -0.2, CASTLE.z, 12); return (x: number, y: number) => t(x, y); })());
// the causeway out to it from the promenade, and (while it is down) the drawbridge from its end to the gate
export const CAUSEWAY = isle('the causeway', rectPoly(CASTLE.way.x0 - 20, CASTLE.way.x1, 279, CASTLE.way.y1), (x, y) => x < CASTLE.way.x0 ? CASTLE.z : 0.15 + (CASTLE.way.z - 0.15) * ss(279, 302, y));
CAUSEWAY.box = [CASTLE.way.x0 - 20, CASTLE.way.x1, 279, CASTLE.way.y1]; CAUSEWAY.shore = [[CASTLE.way.x0, 279], [CASTLE.way.x1, 279], [CASTLE.way.x1, CASTLE.way.y1], [CASTLE.way.x0 - 20, CASTLE.way.y1 - 6], [CASTLE.way.x0 - 20, CASTLE.gateY - 4], [CASTLE.way.x0, CASTLE.gateY - 4]];

// ---- Temple Rock ----
// A long flat-topped rock with the temples on it and a theatre in its south side.
export const ACRO = { z:27, top:[2186, 2366, 338, 424], parthenon:[2272, 356, 70, 31], erech:[2226, 346, 23, 12], gate:[2194, 372, 14, 26], nike:[2192, 404, 6, 9], theatre:[2262, 430], r:[9.5, 40], stair:[2150, 385] };
export const TEMPLE_ROCK = isle('Temple Rock', blob(2272, 390, 124, 80, 0.7, 0.05), (() => { const [x0, x1, y0, y1] = ACRO.top, top = roundPoly(rectPoly(x0, x1, y0, y1), 22), t = terrace(top, 2, ACRO.z, 9), [cx, cy] = ACRO.theatre, [r0, r1] = ACRO.r; let shore: Pt[];
  return (x: number, y: number) => { shore ??= TEMPLE_ROCK.shore; const d = Math.hypot(x - cx, y - cy);
    if (y < cy + 2 && d < r1) return d < r0 ? 3 : 3 + (d - r0) / (r1 - r0) * 17;
    // (the way up from the landing on the west: a ramp to the gate)
    if (Math.abs(y - ACRO.stair[1]) < 6 && x < ACRO.gate[0] && x > ACRO.stair[0]) return 2 + (ACRO.z - 2) * (x - ACRO.stair[0]) / (ACRO.gate[0] - ACRO.stair[0]);
    return Math.max(0.6 + 1.4 * ss(0, 7, edgeDist(shore, x, y)), t(x, y)); }; })());

// ---- Harbour Point ----
// Made land off the coast road between the port and the aqueduct, for the football ground: the pitch in the middle, the
// stands round it under one pleated shell.
export const PITCH = { c:[1134, 364], hw:52.5, hd:34, z:1.2, run:6, stand:23 };
export const POINT = isle('Harbour Point', roundPoly(rectPoly(1026, 1242, 284, 445), 26), (x, y) => { const dx = Math.abs(x - PITCH.c[0]), dy = Math.abs(y - PITCH.c[1]); return dx < PITCH.hw + 5 && dy < PITCH.hd + 5 ? PITCH.z : 0.15 + 0.85 * ss(284, 292, y); });

// ---- Ember Isle ----
// One mountain that is both a volcano and a ski hill, like Etna: the crater at the top, ravines down the north and east,
// a smooth white shoulder on the south-west with the runs on it, and the village on a flat by the shore at their foot.
export const EMBER = { peak:[2142, 690], h:128, crater:17, deep:13, snow:46, village:[1998, 838], flat:[34, 66], top:[2096, 722], base:[2016, 822] };
export const EMBER_ISLE = isle('Ember Isle', blob(2112, 706, 278, 164, 3.1, 0.05), (() => { const [px, py] = EMBER.peak, [vx, vy] = EMBER.village; let R: Float32Array;
  // (how far the shore is from the peak in each direction, once)
  const reach = () => { R = new Float32Array(361); const s = EMBER_ISLE.shore; for (let i = 0; i <= 360; i++) { const a = i / 180 * Math.PI, dx = Math.cos(a), dy = Math.sin(a); let best = Infinity; for (let q = 0, j = s.length - 1; q < s.length; j = q++) { const [ax, ay] = s[j], ex = s[q][0] - ax, ey = s[q][1] - ay, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue; const t = ((ax - px) * ey - (ay - py) * ex) / det, u = ((ax - px) * dy - (ay - py) * dx) / det; if (t > 0 && u >= 0 && u <= 1 && t < best) best = t; } R[i] = best; } };
  return (x: number, y: number) => { if (!R) reach(); const dx = x - px, dy = y - py, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), deg = ((a * 180 / Math.PI) + 360) % 360, i = Math.floor(deg), r = R[i] + (R[i + 1] - R[i]) * (deg - i), { h, crater:c, deep } = EMBER;
    if (d < c) return h - deep * (1 - (d / c) ** 2);
    const t = Math.min(1, (d - c) / (r - c)), rough = 1 - 0.85 * Math.exp(-(((a - 2.5) / 0.75) ** 2)), rav = (Math.abs(Math.sin(a * 5.5 + 1.2 + t * 0.9)) - 0.6) * 11 * rough * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 1.2 * (t < 0.8 ? 1 : 0), z = 0.9 + (h - 0.9) * (1 - t) ** 1.5 + rav, w = 1 - ss(EMBER.flat[0], EMBER.flat[1], Math.hypot(x - vx, (y - vy) * 1.15));
    return Math.max(0.7, z + (2.4 - z) * w); }; })());
// the runs, from the top station down to the village
export const RUNS: [string, string, number[][]][] = [['Cinder', 'blue', [[2094, 726], [2070, 742], [2084, 764], [2052, 776], [2060, 796], [2030, 806], [2016, 818]]], ['Ash Wednesday', 'red', [[2090, 720], [2058, 722], [2040, 746], [2036, 772], [2022, 790], [2012, 816]]], ['The Chimney', 'black', [[2096, 716], [2060, 700], [2020, 716], [2004, 752], [2008, 784], [2006, 812]]]];
export const LAVA = [[2152, 694], [2184, 704], [2222, 700], [2262, 716], [2306, 712], [2350, 724], [2412, 723]];

// ---- Rosemarch ----
// The field between two castles: Whitethorn at its north end, Blackthorn at its south, their gates facing each other
// over it. Each castle is a ward (half its width, half its depth) round its middle.
export const ROSE = { z:2.8, field:[858, 636], w:34, d:25, castles:[[858, 522], [858, 752]], wall:8.4 };
export const ROSEMARCH = isle('Rosemarch', blob(858, 637, 112, 160, 5.2, 0.045), (() => { let sh: Pt[]; return (x: number, y: number) => { sh ??= ROSEMARCH.shore; return 0.7 + (ROSE.z - 0.7) * ss(1, 13, edgeDist(sh, x, y)); }; })());

// ---- Halcyon ----
// The new city on its own island south of the old town: its outline a closed curve through a few points, a basin let into
// the south side. Where its buildings stand is here, since the ground's lines flow round them.
export const curve = (pts: Pt[], step = 7, closed = true): Pt[] => { const n = pts.length, out: Pt[] = [], P = (i: number) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let q = 0; q < m; q++) { const t = q / m, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } }
  if (!closed) out.push(pts[n - 1]); return out; };
export const CITY2 = { z:3, reed:[58, 505], twins:[178, 512], loop:[345, 498], petals:[487, 490], pebbles:[[505, 598, 27, 52], [557, 610, 24, 43], [548, 657, 27, 60], [499, 649, 22, 39]], swell:[216, 662], farm:[40, 660], station:[196, 591],
  bridge:{ x:478, y0:284, y1:436, z:10 },
  track:[[250, 448], [306, 459], [345, 498], [384, 537], [430, 572], [452, 636], [455, 716], [446, 774], [414, 788], [380, 792], [346, 788], [314, 772], [306, 720], [300, 652], [284, 605], [236, 591], [150, 591], [54, 584], [2, 556], [-8, 500], [28, 455], [120, 446], [190, 446]],
  road:[[475.5, 300], [475.5, 420], [462, 437], [380, 434], [290, 435], [190, 433], [90, 435], [16, 446], [-20, 500], [-18, 580], [10, 612], [80, 607], [160, 608], [240, 609], [300, 588], [360, 584], [420, 557], [480, 550], [550, 549], [598, 536], [604, 490], [580, 450], [530, 436], [494, 436], [480.5, 420], [480.5, 300], [484.5, 288], [478, 281.5], [471.5, 288]] };
export const HALCYON = isle('Halcyon', curve([[-40, 520], [-30, 452], [40, 424], [140, 419], [260, 421], [370, 420], [478, 424], [580, 424], [652, 452], [680, 525], [668, 610], [680, 690], [644, 740], [560, 752], [480, 746], [428, 728], [413, 690], [400, 650], [374, 622], [342, 615], [327, 634], [350, 668], [354, 710], [328, 744], [250, 752], [140, 745], [50, 750], [-18, 720], [-40, 645], [-30, 580]]), (() => { let sh: Pt[]; return (x: number, y: number) => { sh ??= HALCYON.shore; return 0.8 + (CITY2.z - 0.8) * ss(1, 9, edgeDist(sh, x, y)); }; })());

// ---- Halcyon Field ----
// The airport, a long flat island south of the city: the terminal under the maglev's south end, stands in front of it, a
// taxiway, the runway along the plate's edge. Everything moves one way round: down on to the runway eastward, off it at the
// east end, back along the taxiway, into a stand; out again, on west, round and away.
export const FIELD = { z:2.2, x0:-52, x1:706, y0:770, y1:954, hall:[380, 798], runway:928, rw:17, taxi:880, stands:[246, 292, 338, 422, 468, 514], nose:819, tower:[590, 806], hangar:[96, 818], start:-6, off:636, pads:[[176, 800], [198, 800]] };
export const HALCYON_FIELD = isle('Halcyon Field', roundPoly(rectPoly(FIELD.x0, FIELD.x1, FIELD.y0, FIELD.y1), 26), (() => { let sh: Pt[]; return (x: number, y: number) => { sh ??= HALCYON_FIELD.shore; return 0.8 + (FIELD.z - 0.8) * ss(0, 5, edgeDist(sh, x, y)); }; })());
