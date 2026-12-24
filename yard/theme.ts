// @ts-nocheck
import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { U, patch } from './kernel/light';
import { COLOUR, FILL_C, LINE_C, mixPaints } from './kernel/paint';

// ---- tokens → materials ----
export const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
// window and lamp read as dark glass and pale metal by day, and light up at night; screen is a pierced screen's
// holes, two-tone dark by day (the shadow behind the lattice) and lit like a window after dark
const FILL_TOK = { ground:'--ground', road:'--road', body:'--body', deck:'--deck', kob:'--ko', kod:'--ko-deck', glass:'--glass', livef:'--live',
  window:'--glass', lamp:'--deck', sea:'--sea', sand:'--sand', grass:'--grass', snow:'--snow', screen:'--ko', foam:'--foam' };
const LINE_TOK = { line:'--line', detail:'--detail', koline:'--ko-line', live:'--live',
  // the same two again for what is too close-set to draw from far off, where it only fills in grey: left out there
  fine:'--line', hair:'--detail', frond:'--line' };
export const TEXT_TOK = { ink:'--ink', paint:'--line' };
// Night is one palette for both themes: the day colours slide toward it after dusk.
const NIGHT = {
  fill:{ ground:'#0e0f10', road:'#0a0b0b', body:'#111213', deck:'#141516', kob:'#8c9093', kod:'#999da0', glass:'#08090a', livef:'#f4f5f5',
    window:'#e9ebec', lamp:'#f4f5f5', sea:'#090a0b', sand:'#141516', grass:'#0c0d0e', snow:'#232628', screen:'#e9ebec', foam:'#3a3f43' },
  line:{ line:'#33373a', detail:'#202325', koline:'#3d4144', live:'#f4f5f5', fine:'#33373a', hair:'#202325', frond:'#33373a' },
  text:{ ink:'#70757a', paint:'#33373a' } };
export const FILL = {}, LINE = {}, TEXT = { ink:[], paint:[] };
// Faces are flat and unlit, pushed back a hair so the hairlines drawn on them always win the depth test.
for (const k in FILL_TOK) FILL[k] = new THREE.MeshBasicMaterial({ side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1 });
// 1 css px at any zoom: the WebGL stand-in for vector-effect:non-scaling-stroke.
for (const k in LINE_TOK) LINE[k] = new LineMaterial({ linewidth:1, worldUnits:false });
// the sun's shade on them all, but for what is live (lit from inside, so to speak)
const LAMPS = ['window', 'lamp', 'screen'];
for (const k in FILL) if (k !== 'livef') patch(FILL[k], LAMPS.includes(k) ? 'lit' : k === 'sea' ? 'sea' : ['ground', 'grass', 'sand'].includes(k) ? 'grain' : k === 'glass' ? 'glass' : 'face');
for (const k in LINE) if (k !== 'live') patch(LINE[k], 'line');
// the sea draws its swell and its surf itself, in the detail line's colour and in foam's
U.uSwell.value = LINE.detail.color; U.uFoam.value = FILL.foam.color;
const DAYC = { fill:{}, line:{}, text:{} }, NIGHTC = { fill:{}, line:{}, text:{} };
for (const g in NIGHT) for (const k in NIGHT[g]) NIGHTC[g][k] = new THREE.Color(NIGHT[g][k]);
// how much darker a face in the shade is: the theme's own by day (--shade), the night palette's after dark
export const SHADE = { day:0, night:0.42, now:0 };
// the same in colour: a day and a night for each token (the colour map is one for both themes, dimmer in the dark one)
const pair = o => Object.fromEntries(Object.entries(o).map(([k, [a, b]]) => [k, [new THREE.Color(a), new THREE.Color(b)]])), CF = pair(FILL_C), CL = pair(LINE_C), SHOAL = [new THREE.Color('#93e9da'), new THREE.Color('#12304a')], tmp = new THREE.Color();
let dusk = 0;   // 0 is full day, 1 full night
export function applyTheme() {
  for (const k in FILL_TOK) DAYC.fill[k] = new THREE.Color(css(FILL_TOK[k]));
  for (const k in LINE_TOK) DAYC.line[k] = new THREE.Color(css(LINE_TOK[k]));
  for (const k in TEXT_TOK) DAYC.text[k] = new THREE.Color(css(TEXT_TOK[k]));
  SHADE.day = parseFloat(css('--shade')) || 0;
  shade(dusk, true);
}
// windows and lamps come on early in the dusk and go off late in the dawn
export function shade(n, force) {
  if (!force && Math.abs(n - dusk) < 0.002) return;
  dusk = n; const lit = Math.min(1, n * 1.8); SHADE.now = SHADE.day + (SHADE.night - SHADE.day) * n; U.uLitK.value = 1 - lit;
  for (const k in FILL) FILL[k].color.copy(DAYC.fill[k]).lerp(NIGHTC.fill[k], LAMPS.includes(k) ? lit : n);
  for (const k in LINE) LINE[k].color.copy(DAYC.line[k]).lerp(NIGHTC.line[k], n);
  const dark = new THREE.Color(css('--bg')).getHSL({}).l < 0.4, dim = dark ? 0.42 : 1, alt = ([a, b], n) => tmp.copy(a).multiplyScalar(dim).lerp(b, n); mixPaints(n, dim);
  for (const k in FILL) { const c = alt(CF[k], LAMPS.includes(k) ? lit : n); if (FILL[k].userData.alt) FILL[k].userData.alt.copy(c); else FILL[k].color.lerp(c, COLOUR.share); }
  for (const k in LINE) { const c = alt(CL[k], n); if (LINE[k].userData.alt) LINE[k].userData.alt.copy(c); else LINE[k].color.lerp(c, COLOUR.share); } U.uSwellC.value.copy(alt([new THREE.Color('#a9dfec'), new THREE.Color('#17304f')], n)); U.uFoamC.value.copy(alt(CF.foam, n)); U.uShoal.value.copy(alt(SHOAL, n));
  for (const k in TEXT) { const c = DAYC.text[k].clone().lerp(NIGHTC.text[k], n); for (const m of TEXT[k]) m.color.copy(c); }
}
