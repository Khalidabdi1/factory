import { blob, edgeDist, inside, rectPoly, roundPoly, type Pt } from './shore';

// ---- the islands ----
// Plain arithmetic, no scene: where each piece of new land south of the coast lies, its outline, and how high it stands
// at a point (layout's zAt reads it, so people walk on it). The builders in world/ draw it, the sims in sim/ live on it.
//
//   Wembury Point   x 1036–1232, y 286–436    made land off the coast road: the football ground
//   Isola Romana    x 1030–1306, y 450–772    the Colosseum on its terrace, the forum, the harbour on the south side; the
//                                             aqueduct comes over the strait to it from Harrow Ridge, along x 1254
//   Desert Isle     x 1336–1780, y 462–806    the pyramids and the Sphinx
//   Castle Rock     x 1946–2086, y 306–424    the castle, by its causeway from the coast road
//   Temple Rock     x 2140–2404, y 300–478    the acropolis
//   Ember Isle      x 1812–2412, y 524–892    the volcano, the snow and the pistes on its shoulder, the village
//   Farrow Field    x  −52– 956, y 500–812    the airport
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
