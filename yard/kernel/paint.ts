import * as THREE from 'three';

// ---- colour ----
// The map is drawn in two greys, and can be in colour. Every face carries the number of a paint (0: none, it takes its
// fill's own colour), given to it while it is built: by the builder (painted('leaf', () => …) round whatever draws the
// leaves), or by the name its part is built under (SCHEMES), so most builders know nothing about it. The shader mixes from
// grey to paint by uWash, a circle on the screen that grows from the middle of the view when the button is pressed.
export const COLOURS: Record<string, string> = {
  leaf:'#7fbb5e', leaf2:'#5aa054', pine:'#3f8a64', palm:'#93c46b', trunk:'#94714f', soil:'#c79f6c', sandstone:'#e9d09c', marble:'#f6f0e2', terracotta:'#dd7f61', brick:'#c76f58',
  cream:'#f8ebcf', peach:'#f6bd9d', mint:'#bfe5d0', sky:'#b7dcf2', lilac:'#d6caee', butter:'#f8df92', rose:'#efabb3', stone:'#d3cabb', slate:'#64768a', navy:'#2f4c72', steel:'#b3c2cf', concrete:'#e4e4de', asphalt:'#a2a9b0', tealglass:'#9adbd2', blueglass:'#93c6ee', lilacglass:'#bcc4f2', bronzeglass:'#f0cfa2', mintglass:'#b3e6c4',
  red:'#e2524a', orange:'#f3913f', yellow:'#f8ca4b', green:'#53b381', teal:'#42aca7', blue:'#4289d0', violet:'#8a70c4', skin:'#ecba96', skin2:'#b27b57', skin3:'#7d543c', hair:'#4c392f', blond:'#d9b06a', denim:'#54749f',
  white:'#fcfcf9', black:'#2f353d', gold:'#e3b650', wood:'#bf9163', wheat:'#efd67f', rust:'#ad6140', basalt:'#5a5058', ice:'#eaf5fc', rock:'#bfae9a', lawn:'#a3d17f', meadow:'#c3e08f', hill:'#9ccb7c', bronze:'#b98a4a', pool:'#7fd3e6', earth:'#dcc7a0', pave:'#ece7da', mauve:'#b48fb8',
  // stand-ins, changed for each car or person when it is cloned (repaint)
  coat:'#4289d0', top:'#e2524a', bottom:'#54749f', mane:'#4c392f' };
const NAMES = Object.keys(COLOURS), N = 72; export const paintOf = (n: string) => NAMES.indexOf(n) + 1;
let cur = 0, wear: Record<string, number> | null = null; export const inkNow = (k = '') => cur || wear?.[k] || 0;
// a scheme for whatever is drawn inside f: a paint for some fills only (its walls, say, and not its windows)
export function wearing<T>(s: Record<string, string>, f: () => T): T { const was = wear; wear = { ...was, ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, paintOf(v)])) }; try { return f(); } finally { wear = was; } }
export const deal = <T>(a: T[], x: number, y: number): T => a[Math.abs(Math.round(x * 3.7 + y * 7.3)) % a.length];
export function painted<T>(n: string | null, f: () => T): T { const was = cur; cur = n ? paintOf(n) : 0; try { return f(); } finally { cur = was; } }
// a face's own colour in the colour map, where no paint says otherwise: by day, and after dark
export const FILL_C: Record<string, [string, string]> = { ground:['#dbe7c0', '#141c26'], road:['#a3abb3', '#10151e'], body:['#f5efe2', '#1c2432'], deck:['#ebe5d7', '#1f2837'], kob:['#46566a', '#3b4a63'], kod:['#5c6e86', '#46577a'], glass:['#b3dcec', '#0f1a2b'], livef:['#ff6a34', '#ffa347'],
  window:['#a7d4e8', '#ffd78c'], lamp:['#fff0c4', '#ffe7ae'], sea:['#58bcdc', '#0a1a30'], sand:['#f8dfa6', '#2b2a31'], grass:['#a3d17f', '#16261e'], snow:['#ffffff', '#2f3d54'], screen:['#46647f', '#ffd78c'], foam:['#f7feff', '#4a6a8c'] };
export const LINE_C: Record<string, [string, string]> = { line:['#33415a', '#4a5a7a'], detail:['#5b6a78', '#2c3954'], koline:['#26313f', '#5a6c8c'], live:['#e8431f', '#ffb45e'], frond:['#5d9a4d', '#2a4a3c'], fine:['#33415a', '#3b4860'], hair:['#5b6a78', '#27324a'] };
export const PAINTS = { value:Array.from({ length:N }, () => new THREE.Vector3()) };
const DAY = NAMES.map(n => new THREE.Color(COLOURS[n]));
export function mixPaints(dusk: number, dim: number) { DAY.forEach((c, i) => { const v = PAINTS.value[i + 1], k = (d: number, nk: number, add: number) => d * dim * (1 - dusk) + (d * nk + add) * dusk; v.set(k(c.r, 0.04, 0.004), k(c.g, 0.052, 0.007), k(c.b, 0.095, 0.017)); }); }
// what a part is painted with, by the name it is built under: a paint for each of its fills (or a list, dealt round)
type Scheme = Record<string, string | string[]>;
export const CAR_COATS = ['red', 'blue', 'teal', 'yellow', 'white', 'slate', 'orange', 'green', 'navy', 'rose'], CLOTHS = ['red', 'blue', 'yellow', 'teal', 'orange', 'violet', 'green', 'rose', 'white', 'navy', 'peach', 'mint'], TROUSERS = ['denim', 'navy', 'slate', 'wood', 'black', 'stone'], HAIRS = ['hair', 'black', 'blond', 'rust', 'hair', 'steel'], SKINS = ['skin', 'skin', 'skin2', 'skin3', 'skin'], WALLS = ['cream', 'peach', 'mint', 'sky', 'butter', 'rose', 'lilac', 'white'], ROOFS = ['terracotta', 'brick', 'slate', 'rust', 'terracotta', 'teal'];
export const SCHEMES: Record<string, Scheme> = {};
export const scheme = (names: string, s: Scheme) => { for (const n of names.split(' ')) SCHEMES[n] = s; };
const dealt: Record<string, number> = {};
export function inkFor(name: string | undefined, ink: Record<string, number[]>) {
  const S = name ? SCHEMES[name] : undefined; if (!S) return; const d = dealt[name!] = (dealt[name!] ?? -1) + 1;
  for (const k in S) { const a = ink[k]; if (!a) continue; const v = S[k], p = paintOf(Array.isArray(v) ? v[d % v.length] : v); for (let i = 0; i < a.length; i++) if (!a[i]) a[i] = p; }
}
// a clone in other paints: the same geometry with its paint numbers changed (kept, so a colour is made once)
const kept = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
export function repaint(g: THREE.Object3D, swap: Record<string, string>) {
  const map = Object.entries(swap).map(([a, b]) => [paintOf(a), paintOf(b)]), key = map.join('|'), on = new Map(map as [number, number][]);
  g.traverse((o: any) => { const a = o.geometry?.attributes?.aPaint; if (!a || !o.userData.fill) return; let m = kept.get(o.geometry); if (!m) kept.set(o.geometry, m = new Map()); let q = m.get(key);
    if (!q) { let hit = false; const out = new Uint8Array(a.array.length); for (let i = 0; i < out.length; i++) { const v = on.get(a.array[i]); if (v) hit = true; out[i] = v ?? a.array[i]; } if (hit) { q = new THREE.BufferGeometry(); for (const k in o.geometry.attributes) q.setAttribute(k, o.geometry.attributes[k]); q.setAttribute('aPaint', new THREE.BufferAttribute(out, 1)); q.boundingBox = o.geometry.boundingBox; q.boundingSphere = o.geometry.boundingSphere; } else q = o.geometry; m.set(key, q!); }
    o.geometry = q; }); return g;
}
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ h >>> 13) >>> 0; };
// ---- the wash ----
export const WASH = { uWash:{ value:new THREE.Vector4(0, 0, 0, 1) }, uWashIn:{ value:new THREE.Vector2(0, 0) }, uSky:{ value:new THREE.Vector3(1, 1, 1) } };   // middle on the screen's plane and radius (metres), how soft its edge; what is inside it, and outside
export const COLOUR = { on:false, r:0, going:false, share:0 };
export function setColour(on: boolean, target: THREE.Vector3, now = false) { COLOUR.on = on; WASH.uWashIn.value.set(on ? 1 : 0, now ? (on ? 1 : 0) : on ? 0 : 1); COLOUR.r = 0; COLOUR.going = !now; COLOUR.share = now ? (on ? 1 : 0) : COLOUR.share; const w = WASH.uWash.value; w.x = (target.x - target.z) * Math.SQRT1_2; w.y = (target.x + target.z) * 0.40825 - target.y * 0.8165; w.z = 0; }
export function runWash(dt: number, reach: number) { if (!COLOUR.going) return false; COLOUR.r = Math.min(1, COLOUR.r + dt / 1.7); const e = COLOUR.r * COLOUR.r * (3 - 2 * COLOUR.r); WASH.uWash.value.z = e * reach * 1.25; WASH.uWash.value.w = reach * 0.1; COLOUR.share = COLOUR.on ? e : 1 - e; if (COLOUR.r >= 1) { COLOUR.going = false; WASH.uWashIn.value.set(COLOUR.on ? 1 : 0, COLOUR.on ? 1 : 0); } return true; }
export const WASH_GLSL = `uniform vec4 uWash; uniform vec2 uWashIn; uniform vec3 uAlt, uSky;
float wash(vec3 p) { if (uWashIn.x == uWashIn.y) return uWashIn.x; vec2 s = vec2((p.x - p.z) * 0.70711, (p.x + p.z) * 0.40825 - p.y * 0.8165); return mix(uWashIn.x, uWashIn.y, smoothstep(uWash.z - uWash.w, uWash.z, distance(s, uWash.xy))); }
`;

// ---- who is painted what ----
scheme('car carLite', { body:'coat', deck:'coat', kob:'coat', kod:'coat' });
scheme('tractorBody tractorLite tractor', { body:'red', deck:'red', kob:'black', kod:'slate' }); scheme('trailer trailerLite skeletal', { body:'white', deck:'steel', kob:'slate' }); scheme('van vanBody', { body:'teal', deck:'teal', kob:'navy' }); scheme('parcelVan', { body:'orange', deck:'orange' });
scheme('bus', { body:'red', deck:'white', kob:'red', kod:'red' }); scheme('brtFront brtRear brt', { body:'teal', deck:'white', kob:'teal', kod:'teal' }); scheme('police', { body:'white', deck:'white', kob:'blue', kod:'blue' }); scheme('fireEngine', { body:'red', deck:'red', kob:'red', kod:'white' });
scheme('forklift mast2 carriage', { body:'yellow', deck:'yellow', kob:'black' }); scheme('pallet load', { body:'wood', deck:'wood', kob:'orange', kod:'orange' }); scheme('heliBody', { body:'blue', deck:'blue', kob:'navy' });
scheme('loco', { body:'orange', deck:'orange', kob:'navy' }); scheme('flatWagon carrier', { body:'steel', deck:'steel', kob:'rust' }); scheme('metroCar metroCarLite', { body:'white', deck:'steel', kob:'violet', kod:'violet' });
scheme('houseShell', { body:WALLS, deck:ROOFS, kob:'slate' }); scheme('houseBase gardens', { body:'stone', deck:'pave', ground:'lawn' }); scheme('villaShell', { body:'white', deck:'concrete', kob:'slate' }); scheme('flats', { body:'butter', deck:'concrete' });
scheme('factory', { body:'brick', deck:'steel', kob:'slate' }); scheme('whShell', { body:'sky', deck:'steel', kob:'navy' }); scheme('shopShell', { body:'mint', deck:'white', kob:'green' }); scheme('bankShell', { body:'marble', deck:'stone' }); scheme('townHall', { body:'sandstone', deck:'teal' }); scheme('cafe', { body:'peach', deck:'red' });
scheme('worksShell', { body:'steel', deck:'white', kob:'blue' }); scheme('lighthouse', { body:'white', deck:'white', kob:'red', kod:'red' }); scheme('pier', { body:'wood', deck:'wood' }); scheme('wheelStand rim', { body:'white', deck:'white', kob:'red' }); scheme('cabin coasterCar', { body:['red', 'yellow', 'blue', 'green', 'orange', 'violet'], deck:['red', 'yellow', 'blue', 'green', 'orange', 'violet'], kob:['red', 'yellow', 'blue', 'green', 'orange', 'violet'], kod:['red', 'yellow', 'blue', 'green', 'orange', 'violet'] }); scheme('carouselBase', { body:'rose', deck:'butter', kob:'red', kod:'red' });
scheme('sailboat', { body:'white', deck:'wood', kob:'red' }); scheme('motorboat', { body:'white', deck:'wood', kob:'blue' }); scheme('fishingBoat', { body:'blue', deck:'wood', kob:'red' }); scheme('ship hull', { body:'white', deck:'rust', kob:'navy', kod:'rust' }); scheme('tug', { body:'white', deck:'wood', kob:'red', kod:'orange' });
scheme('box cargoPart yardStacks', { body:['blue', 'orange', 'teal', 'white', 'yellow'], deck:['blue', 'orange', 'teal', 'white', 'yellow'], kob:['red', 'navy', 'green', 'rust'], kod:['red', 'navy', 'green', 'rust'] }); scheme('stsFrame boomPart trolley', { body:'red', deck:'red', kob:'red', kod:'red' }); scheme('rtgFrame girder spreader', { body:'yellow', deck:'yellow', kob:'yellow', kod:'yellow' }); scheme('yardTractor', { body:'yellow', deck:'yellow' });
scheme('range', { body:'rock', deck:'hill', ground:'hill', grass:'hill' }); scheme('eastLand', { ground:'hill', body:'rock', deck:'hill' }); scheme('emberIsle', { ground:'hill', body:'basalt', kob:'basalt', kod:'basalt' });
scheme('sheep', { body:'white', deck:'white', kob:'black' }); scheme('cow', { body:'white', deck:'white', kob:'rust', kod:'rust' }); scheme('pig', { body:'rose', deck:'rose' }); scheme('hen', { body:'orange', deck:'orange' }); scheme('dog', { body:'wood', deck:'wood', kob:'black' }); scheme('horse', { body:'rust', deck:'rust', kob:'hair', kod:'hair' }); scheme('camel', { body:'sandstone', deck:'sandstone', kob:'red', kod:'red' });
scheme('millShell capShell', { body:'white', deck:'white', kob:'slate' }); scheme('sailFrames shutters', { body:'white', deck:'white' }); scheme('booster ship piece barrel whole', { body:'steel', deck:'steel', kob:'black', kod:'black' }); scheme('greatPyramid greatPyramidCut', { body:'sandstone', deck:'sandstone', snow:'marble' }); scheme('desertIsle', { body:'sandstone', deck:'sandstone', kob:'brick', kod:'brick', ground:'earth' });
scheme('colosseum80 colosseumNow colosseumCut', { body:'sandstone', deck:'sandstone', kob:'red', kod:'red' }); scheme('aqueduct', { body:'sandstone', deck:'sandstone' }); scheme('isolaRomana', { body:'marble', deck:'terracotta', ground:'pave' }); scheme('castle', { body:'stone', deck:'stone', kob:'slate', kod:'slate', ground:'lawn' }); scheme('templeRock', { body:'marble', deck:'marble', ground:'earth', kob:'bronze' }); scheme('rosemarch', { body:'stone', deck:'stone', ground:'lawn', kob:'red', kod:'red' });
scheme('stadium', { ground:'pave', kob:'bronze', kod:'bronze', sand:'meadow' }); scheme('shell shellNear shellFar', { kob:'bronze', kod:'bronze' }); scheme('halcyonGround', { ground:'pave', road:'steel' }); scheme('airport', { kob:'slate', ground:'pave' }); scheme('mag', { body:'white', kob:'teal' }); scheme('pod', { snow:'coat', kob:'slate' }); scheme('airTaxi', { snow:'yellow', body:'white' }); scheme('twin', { kob:'blue', kod:'blue' }); scheme('wing', { kob:'orange', kod:'orange' }); scheme('tug2', { kob:'yellow' });
scheme('world woods newhavenGround eastRoad circuitBase circuit portGround motorsSite starbase starbaseGround', { glass:'asphalt' }); scheme('upperArm forearm weldHead swivel pedestal', { body:'orange', deck:'orange', kob:'orange', kod:'orange' }); scheme('worksInside', { kob:'blue', kod:'slate' }); scheme('halcyonTowers halcyonLow', { body:'concrete', kob:'slate' });
scheme('ball', { body:'white', kob:'black' });
export const FLATS = ['peach', 'butter', 'rose', 'mint', 'sky', 'lilac'], BLOCKS_ = ['terracotta', 'sandstone', 'cream', 'teal', 'mauve', 'brick'], GLASSES = ['blueglass', 'tealglass', 'lilacglass', 'bronzeglass', 'mintglass'];
// how the sky colours everything in the colour map: gold for an hour or so round sunrise and sunset
export function skyAt(h: number) { const g = Math.max(0, 1 - Math.abs(h - 6.4) / 1.3, 1 - Math.abs(h - 18.2) / 1.6), k = g * g * (3 - 2 * g); WASH.uSky.value.set(1 + 0.1 * k, 1 - 0.13 * k, 1 - 0.34 * k); }
// the sky behind the map: its two ends, top and foot, through the day
const SKY: [number, string, string][] = [[0, '#070d1c', '#131c36'], [4.8, '#0a1226', '#1c2547'], [5.8, '#39507f', '#f0a884'], [6.8, '#8fc3e6', '#ffdcae'], [8.5, '#a9d9f5', '#eef8f4'], [16, '#a4d6f5', '#f1f8f1'], [17.6, '#9fc2e2', '#ffd9a0'], [18.8, '#6b6aa3', '#ff9f72'], [20, '#1b2550', '#5c4a78'], [21.2, '#080e1f', '#141d38'], [24, '#070d1c', '#131c36']];
const ca = new THREE.Color(), cb = new THREE.Color();
export function skyOf(h: number): [string, string] { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++; const a = SKY[i], b = SKY[i + 1], f = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))); return [1, 2].map(k => `#${ca.set(a[k] as string).lerp(cb.set(b[k] as string), f).getHexString()}`) as [string, string]; }
