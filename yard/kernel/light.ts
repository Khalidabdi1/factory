import * as THREE from 'three';
import { shoreMap } from '../shore';
import { PAINTS, WASH, WASH_GLSL } from './paint';

// ---- light on flat fills ----
// The faces are still flat and unlit in three.js's terms: a material a token. What is added to each, in its own shader,
// is the sun: a face turned away from it, or in something's shadow, is the token's colour a step darker (--shade says how
// big a step). The sun goes over from the east in the morning by the south at noon to the west in the evening, so the
// shadows swing round and lengthen through the day; after dark a fixed, fainter moon takes over. Lines in the shade darken
// with the faces they are drawn on.
//
// The shadow map is drawn by hand rather than by three.js's lights, since nothing here is a lit material: an orthographic
// view from the sun, sized to what the camera sees, of the fills that cast (Part marks them with CAST_LAYER).
export const CAST_LAYER = 1, CASTS = new Set(['body', 'deck', 'kob', 'kod', 'glass', 'snow']);
const SIZE = 2048, V3 = THREE.Vector3;
export const U: Record<string, { value: any }> = {
  uO:{ value:new V3() }, uSun:{ value:new V3(0.4, 0.8, 0.4) }, uK:{ value:0 }, uLitK:{ value:1 }, uTx:{ value:0.1 },
  uShadow:{ value:null }, uShadowM:{ value:new THREE.Matrix4() },
  uMap:{ value:null }, uRect:{ value:new THREE.Vector4(0, 0, 1, 1) }, uPool:{ value:0 },
  uT:{ value:0 }, uSwell:{ value:new THREE.Color() }, uFoam:{ value:new THREE.Color() }, uSwellC:{ value:new THREE.Color() }, uFoamC:{ value:new THREE.Color() }, uShoal:{ value:new THREE.Color() }, uPaints:PAINTS, ...WASH };

// ---- lamplight ----
// What a lamp lights after dark: a pool on whatever lies under it, two flat steps, the inner brighter. The builders say
// where their lamps are (their light's middle on the ground, how high they hang, how far they reach); once the town is
// built the pools are baked into one map of the whole plate, a texel a metre, so a thousand lamps cost nothing to draw.
// The map holds how far in from its pool's edge a point is (which keeps the edge crisp however close the view comes) and
// the height of the lamp (nothing over it is lit).
export const LAMPS: number[][] = [], lampLight = (x: number, y: number, z: number, r: number, even = 1) => { LAMPS.push([x, y, z, r, even]); };   // even: floodlight, the inner step filling out toward the pool's edge
// other lights that show in the sea (a lit front, a wheel, a lighthouse): where, how high, half how wide, how bright
export const GLINTS: number[][] = [], glint = (x: number, y: number, z: number, r = 2, k = 0.8) => { GLINTS.push([x, y, z, r, k]); };
const HMAX = 128;
export function bakeLight({ x0, x1, y0, y1 }: { x0: number, x1: number, y0: number, y1: number }) {
  const w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0), d = new Uint8Array(w * h * 4);
  for (const [x, y, z, r, even] of LAMPS) {
    const R = r + 2, i0 = Math.max(0, Math.floor(x - x0 - R)), i1 = Math.min(w - 1, Math.ceil(x - x0 + R)), j0 = Math.max(0, Math.floor(y - y0 - R)), j1 = Math.min(h - 1, Math.ceil(y - y0 + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      // (the pool's edge stands at a quarter, so the fall-off runs on past it and filters cleanly)
      const v = 0.25 + 0.75 * even * (1 - Math.hypot(i + 0.5 + x0 - x, j + 0.5 + y0 - y) / r), k = (j * w + i) * 4; if (v <= 0) continue;
      const b = Math.round(Math.min(1, v) * 255), top = Math.min(255, Math.ceil(z / HMAX * 255)); if (b > d[k]) d[k] = b; if (top > d[k + 1]) d[k + 1] = top; }
  }
  // the sea's own: how far each metre of it is from a shore (up to 64 m), and the streaks its lights draw on the water.
  // A light h up over the water is seen in it h further on, straight down the page, smeared the same way by the swell.
  const shore = shoreMap(x0, y0, w, h); for (let i = 0; i < shore.length; i++) d[i * 4 + 2] = Math.min(255, shore[i] * 4);
  for (const [x, y, z, r, k] of [...LAMPS.map(([x, y, z, r]) => [x, y, z, 0.6 + r * 0.04, 0.8]), ...GLINTS]) {
    const len = 4 + z * 0.55, cx = x + z, cy = y + z, R = len + r + 2;
    for (let j = Math.max(0, Math.floor(cy - y0 - R)); j <= Math.min(h - 1, cy - y0 + R); j++) for (let i = Math.max(0, Math.floor(cx - x0 - R)); i <= Math.min(w - 1, cx - x0 + R); i++) {
      const o = j * w + i; if (shore[o] <= 0) continue;
      const dx = i + 0.5 + x0 - cx, dy = j + 0.5 + y0 - cy, u = Math.abs(dx - dy) * 0.7071 / r, v = Math.abs(dx + dy) * 0.7071 / len, a = k * (1 - Math.min(1, u) ** 2) * (1 - Math.min(1, v) ** 1.6);
      d[o * 4 + 3] = Math.min(255, d[o * 4 + 3] + a * 255); }
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.uMap.value = t; U.uRect.value.set(x0, y0, w, h);
}

const VERT = 'varying vec3 vWp; uniform vec3 uO;\n';
const FRAG = `varying vec3 vWp; uniform vec3 uO, uSun; uniform float uK, uLitK, uTx; uniform sampler2DShadow uShadow; uniform mat4 uShadowM;
const vec3 VIEW = vec3(0.57735);
float sunlit(vec3 p) {
  vec3 c = (uShadowM * vec4(p, 1.0)).xyz;
  if (any(lessThan(c, vec3(0.001))) || any(greaterThan(c, vec3(0.999)))) return 1.0;
  float d = 0.75 / ${SIZE}.0;
  return 0.25 * (texture(uShadow, c + vec3(-d, -d * 0.4, 0.0)) + texture(uShadow, c + vec3(d * 0.4, -d, 0.0)) + texture(uShadow, c + vec3(d, d * 0.4, 0.0)) + texture(uShadow, c + vec3(-d * 0.4, d, 0.0)));
}
// how much sun a face gets: none turned away from it, and what the shadow map lets through turned to it
float sunOn(vec3 p) {
  vec3 n = normalize(cross(dFdx(p), dFdy(p))); if (dot(n, VIEW) < 0.0) n = -n;
  // (a wall the sun only grazes is part-way there, which keeps two walls of a corner apart; level ground is all or nothing)
  float k = dot(n, uSun), l = smoothstep(0.0, 0.14, k) * mix(0.45, 1.0, max(smoothstep(0.0, 0.8, k), smoothstep(0.6, 0.95, n.y)));
  return l <= 0.0 ? 0.0 : l * sunlit(p + uO + n * (0.03 + uTx * 1.6));
}
`;
// the light of the lamps on a point: nothing outside a pool, less than half of it in the outer step, all in the inner
const POOL = `uniform sampler2D uMap; uniform vec4 uRect; uniform float uPool;
float pool(vec3 p) {
  if (uPool <= 0.0) return 0.0;
  vec4 m = texture2D(uMap, (p.xz - uRect.xy) / uRect.zw); if (p.y > m.g * ${HMAX}.0 + 0.5) return 0.0;
  float w = clamp(fwidth(m.r), 0.002, 0.2);
  return uPool * (0.4 * smoothstep(0.25 - w, 0.25 + w, m.r) + 0.6 * smoothstep(0.62 - w, 0.62 + w, m.r));
}
`;
// ---- the colour map's brush ----
// What colour adds to flat fills, all worked out from where a point is: each way a face can look has its own tone; ground
// is mottled, and turns from green to ochre as it climbs; glass carries pale streaks of sky; clouds nobody sees drift
// their shadows over everything by day; and after dark no two windows are lit quite alike.
const RICH = `uniform float uT;
float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float clouds(vec2 p) { return smoothstep(0.5, 0.74, vn(p * 0.0042 + uT * vec2(0.0075, 0.0032)) * 0.66 + vn(p * 0.0115 + uT * vec2(0.011, -0.004)) * 0.34); }
vec3 rich(vec3 c, vec3 p, float day, float grain, float glass) {
  vec3 n = normalize(cross(dFdx(p), dFdy(p))); if (dot(n, VIEW) < 0.0) n = -n;
  c *= 1.0 + 0.045 * n.y - 0.15 * max(n.x, 0.0) - 0.035 * max(n.z, 0.0);
  float up = smoothstep(0.35, 0.8, n.y); c *= 1.0 - (1.0 - up) * 0.15 * exp(-max(p.y, 0.0) / 5.5);   // walls darken toward their feet
  if (grain > 0.5) { float fine = vn(p.xz * 0.36) * 0.55 + vn(p.xz * 0.11) * 0.45 - 0.5, big = vn(p.xz * 0.019 + 3.1) - 0.5; c *= 1.0 + up * (0.13 * fine + 0.10 * big); c = mix(c, c * vec3(1.06, 1.0, 0.86), up * clamp(big * 1.6, 0.0, 0.7)); c = mix(c, c * vec3(1.10, 0.90, 0.72), smoothstep(16.0, 78.0, p.y) * 0.75); }
  if (glass > 0.5) { float side = 1.0 - up, s = smoothstep(0.52, 0.66, vn(vec2((p.x - p.z) * 0.05 + p.y * 0.055, (p.x - p.z) * 0.012 - p.y * 0.02))); c = mix(c, vec3(0.86, 0.95, 1.0), side * day * 0.42 * s); c *= mix(1.0, 0.84 + 0.26 * smoothstep(0.0, 110.0, p.y), side); }
  return c * mix(vec3(1.0), vec3(0.80, 0.84, 0.92), day * clouds(p.xz));
}
`;
// ---- the sea ----
// Drawn in the same hairlines as everything else, but by the water's own shader, since it never holds still: the surf,
// lines of foam that form some way out and roll in along every shore, breaking into lengths as they come; the swell, short
// dashes that swim and fade, their size stepping up as the view draws back so there are always about as many of them on
// screen; and after dark the lights along the water, broken into bars by it.
const SEA = `uniform vec3 uSwell, uFoam, uSwellC, uFoamC, uShoal;
float dashes(vec2 p, float s, float px) {
  p /= s; px /= s; vec2 q = p / vec2(9.0, 4.2), id = floor(q); float a = h21(id + 3.7), b = h21(id + 19.1), c = h21(id + 41.3);
  vec2 o = (id + vec2(0.3 + 0.4 * a, 0.2 + 0.6 * b)) * vec2(9.0, 4.2); o.x += sin(uT * 0.33 + b * 6.28) * 1.6;
  float len = 0.4 + 1.1 * c, on = smoothstep(0.1, 0.5, sin(uT * 0.55 + a * 40.0)) * step(0.32, c);
  return on * (1.0 - smoothstep(len - px, len + px, abs(p.x - o.x))) * (1.0 - smoothstep(px * 0.5, px * 1.1, abs(p.y - o.y)));
}
vec3 sea(vec3 col, vec3 p, float wc) {
  vec3 swell = mix(uSwell, uSwellC, wc), white = mix(uFoam, uFoamC, wc);
  vec4 m = texture2D(uMap, (p.xz - uRect.xy) / uRect.zw); float d = m.b * 63.75, px = max(length(vec2(dFdx(p.x), dFdy(p.x))), 1e-4) * 1.2;
  if (wc > 0.0) {   // turquoise over the sand, blue where it is deep, the light moving on the bottom in the shallows, the sun on the top
    float lit = clamp(1.0 - uPool * 26.0, 0.0, 1.0), sh = exp(-max(d, 0.0) / 11.0), far = smoothstep(10.0, 62.0, d), w1 = vn(p.xz * 0.013 + uT * 0.01);
    vec3 c = col * mix(vec3(1.0), vec3(0.42, 0.74, 0.98), far * (0.65 + 0.35 * w1)); c = mix(c, uShoal, sh * 0.72);
    float net = 1.0 - abs(vn(p.xz * 0.42 + uT * 0.35) + vn(p.xz * 0.47 - uT * 0.28) - 1.0) * 4.0; c += uShoal * 0.20 * clamp(net, 0.0, 1.0) * sh * lit * smoothstep(1.1, 0.35, px);
    float gl = smoothstep(0.96, 1.06, vn(p.xz * vec2(0.9, 1.6) + uT * vec2(0.7, 0.4)) * vn(p.xz * vec2(1.3, 0.8) - uT * vec2(0.5, 0.3)) * 1.35) * smoothstep(0.9, 0.3, px) * lit; c += gl * 0.42;
    col = mix(col, c * mix(vec3(1.0), vec3(0.84, 0.88, 0.95), lit * clouds(p.xz)), wc); }
  float l = max(0.0, log2(px * 7.0)), s = exp2(floor(l)), f = fract(l);
  float sw = mix(dashes(p.xz, s, px), dashes(p.xz + 7.7, s * 2.0, px), smoothstep(0.25, 0.75, f)) * smoothstep(8.0, 20.0, d + s * 4.0);
  col = mix(col, swell, sw);
  float w = fwidth(d), ph = d / 6.0 + uT * 0.13 + 0.35 * vn(p.xz * 0.05), id = floor(ph), y = abs(fract(ph) - 0.5) * 6.0;
  float gone = smoothstep(26.0, 6.0, d) * smoothstep(1.6, 0.7, w), len = smoothstep(0.0, 0.06, vn(p.xz * 0.11 + id * 17.3) - 0.36 - d * 0.013);
  float foam = (1.0 - smoothstep(w * 0.6, w * 1.3, y)) * gone * len * step(0.4, d);
  float edge = 0.9 + 0.7 * sin(uT * 0.6 + vn(p.xz * 0.07) * 9.0); foam = max(foam, (1.0 - smoothstep(w * 0.6, w * 1.3, abs(d - edge))) * smoothstep(1.8, 0.8, w) * step(0.05, d));
  col = mix(col, white, foam);
  if (uPool > 0.0 && m.a > 0.0) { float u = (p.x - p.z) * 0.7071, v = (p.x + p.z) * 0.7071, n = vn(vec2(u * 0.3 + uT * 0.2, v * 1.15 - uT * 0.55)); col += mix(vec3(1.0), vec3(1.5, 1.1, 0.55), wc) * uPool * 11.0 * m.a * smoothstep(0.42, 0.5, n * (0.5 + 0.8 * m.a)); }
  return col;
}
`;
type Kind = 'face' | 'lit' | 'line' | 'sea' | 'grain' | 'glass';   // grain: what lies on the ground; glass: panes
export function patch(m: any, kind: Kind) {
  m.userData.alt = new THREE.Color();   // its colour in the colour map (theme.ts keeps it)
  m.onBeforeCompile = (s: any) => {
    Object.assign(s.uniforms, U, { uAlt:{ value:m.userData.alt } });
    if (kind === 'line') {
      s.vertexShader = VERT + s.vertexShader.replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n vWp = (modelMatrix * vec4(position.y < 0.5 ? instanceStart : instanceEnd, 1.0)).xyz - uO;');
      s.fragmentShader = FRAG + WASH_GLSL + POOL + s.fragmentShader.replace('#include <tonemapping_fragment>', 'float wc = wash(vWp + uO); gl_FragColor.rgb = mix(gl_FragColor.rgb, uAlt * uSky, wc);\n gl_FragColor.rgb *= 1.0 - uK * 0.8 * (1.0 - sunlit(vWp + uO + VIEW * (0.08 + uTx)));\n gl_FragColor.rgb += mix(vec3(1.0), vec3(1.4, 1.05, 0.6), wc) * 1.7 * pool(vWp + uO);\n#include <tonemapping_fragment>');
    } else {
      s.vertexShader = VERT + 'attribute float aPaint; uniform vec3 uPaints[72]; varying vec4 vPaint;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz - uO; int pi = int(aPaint + 0.5); vPaint = pi > 0 ? vec4(uPaints[pi], 1.0) : vec4(0.0);');
      // (a window or a lamp shades like any face by day, and not at all once it is lit)
      s.fragmentShader = FRAG + WASH_GLSL + 'varying vec4 vPaint;\n' + POOL + RICH + (kind === 'sea' ? SEA : '') + s.fragmentShader.replace('#include <opaque_fragment>', `float wc = wash(vWp + uO); if (wc > 0.0) { vec3 wp = vWp + uO, tone = mix(uAlt, vPaint.rgb, step(0.5, vPaint.a) ${kind === 'lit' ? '* uLitK' : ''}); float day = clamp(1.0 - uPool * 26.0, 0.0, 1.0);
${kind === 'lit' ? 'float cell = h21(floor(vec2((wp.x - wp.z) * 0.16, wp.y * 0.24)) + 7.0), dark = 1.0 - uLitK; tone = mix(tone, mix(tone * (0.62 + 0.5 * h21(vec2(cell, 3.0))), vec3(0.80, 0.90, 1.0), step(0.86, cell)), dark);\n' : ''}${kind === 'sea' ? '' : `tone = rich(tone, wp, day, ${kind === 'grain' ? '1.0' : '0.0'}, ${kind === 'glass' || kind === 'lit' ? '1.0' : '0.0'});`} outgoingLight = mix(outgoingLight, tone, wc); }
${kind === 'sea' ? 'if (vWp.y + uO.y > -0.62 && vWp.y + uO.y < -0.5) outgoingLight = sea(outgoingLight, vWp + uO, wc);\n' : ''}outgoingLight *= 1.0 - uK ${kind === 'lit' ? '* uLitK' : ''} * (1.0 - sunOn(vWp)) * mix(vec3(1.0), vec3(1.25, 1.08, 0.72), wc); outgoingLight *= mix(vec3(1.0), uSky, wc);   // (shade in colour is cool)
${kind === 'lit' ? '' : 'outgoingLight += mix(vec3(1.0), vec3(1.45, 1.05, 0.55), wc) * pool(vWp + uO);\n'}#include <opaque_fragment>`);
    }
  };
  m.customProgramCacheKey = () => `yard-${kind}`;
  return m;
}

// where the sun is at an hour, and how strong its shade: up at half past five, highest at noon, down by seven. The moon
// stands in the south-west all night. The two fade out into each other at dawn and dusk, when the shade goes flat.
export function sunAt(h: number, out: THREE.Vector3) {
  const t = (h - 5.5) / 13.5, up = t > 0 && t < 1;
  if (up) { const a = Math.PI * t, alt = 0.2 + 0.6 * Math.sin(a) ** 0.9; out.set(Math.cos(a), 0, 0.24 + 0.3 * Math.sin(a)).normalize().multiplyScalar(Math.cos(alt)); out.y = Math.sin(alt);
    return Math.min(1, Math.min(t, 1 - t) / 0.06); }
  out.set(-0.62, 0.62, 0.48).normalize(); const d = h > 12 ? h - 19 : h + 5; return 0.55 * Math.max(0, Math.min(1, Math.min(d, 10.5 - d) / 0.8));
}

export class Shadows {
  rt: THREE.WebGLRenderTarget; cam = new THREE.OrthographicCamera(); mat = new THREE.MeshBasicMaterial({ side:THREE.DoubleSide, colorWrite:false });
  box = new THREE.Box3(); last = new V3(); age = 1e9; tx = 0; calls = 0;
  constructor() {
    const depth = new THREE.DepthTexture(SIZE, SIZE, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture:depth, minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, generateMipmaps:false });
    this.cam.layers.set(CAST_LAYER); U.uShadow.value = depth;
  }
  // Redrawn when the view leaves what the map covers, when the sun has moved on, and every `every` seconds for the sake
  // of what moves (each frame close in, where a car's shadow lagging behind it would show; rarely from far out)
  update(dt: number, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.OrthographicCamera, every: number) {
    this.age += dt; const S = U.uSun.value as THREE.Vector3;
    // the ground (and the air up to a tower's height over it) seen through each corner of the view, in the sun's frame
    const L = this.cam; L.position.copy(S).multiplyScalar(1000); L.up.set(0, 1, 0); L.lookAt(0, 0, 0); L.updateMatrixWorld(); L.matrixWorldInverse.copy(L.matrixWorld).invert();
    const see = new THREE.Box3(), q = new V3();
    for (const x of [camera.left, camera.right]) for (const y of [camera.bottom, camera.top]) for (const z of [-1, 90]) {
      q.set(x / camera.zoom, y / camera.zoom, 0).applyMatrix4(camera.matrixWorld); q.addScaledVector(q.clone().set(1, 1, 1), z - q.y); see.expandByPoint(q.applyMatrix4(L.matrixWorldInverse)); }
    const b = this.box, w = see.max.x - see.min.x, h = see.max.y - see.min.y, turned = this.last.angleTo(S) > 0.004;
    const covered = !turned && see.min.x >= b.min.x && see.max.x <= b.max.x && see.min.y >= b.min.y && see.max.y <= b.max.y && (b.max.x - b.min.x) < w * 1.9;
    if (covered && this.age < every || turned && this.age < every && this.age < 0.4) return;
    // a margin round the view, so a drag does not redraw it each frame; a square of whole texels, so the edges do not crawl
    const side = Math.max(w, h) * 1.24, tx = side / SIZE, cx = Math.round((see.min.x + see.max.x) / 2 / tx) * tx, cy = Math.round((see.min.y + see.max.y) / 2 / tx) * tx;
    b.min.set(cx - side / 2, cy - side / 2, 0); b.max.set(cx + side / 2, cy + side / 2, 0);
    Object.assign(L, { left:b.min.x, right:b.max.x, bottom:b.min.y, top:b.max.y, near:-see.max.z - 420, far:-see.min.z + 20 }); L.updateProjectionMatrix();
    (U.uShadowM.value as THREE.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(L.projectionMatrix).multiply(L.matrixWorldInverse);
    U.uTx.value = tx; this.last.copy(S); this.age = 0;
    const n = renderer.info.render.calls, planes = renderer.clippingPlanes; renderer.clippingPlanes = []; scene.overrideMaterial = this.mat;
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, L); renderer.setRenderTarget(null);
    scene.overrideMaterial = null; renderer.clippingPlanes = planes; this.calls = renderer.info.render.calls - n;
  }
}
