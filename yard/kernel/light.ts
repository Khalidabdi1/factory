import * as THREE from 'three';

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
  uMap:{ value:null }, uRect:{ value:new THREE.Vector4(0, 0, 1, 1) }, uPool:{ value:0 } };

// ---- lamplight ----
// What a lamp lights after dark: a pool on whatever lies under it, two flat steps, the inner brighter. The builders say
// where their lamps are (their light's middle on the ground, how high they hang, how far they reach); once the town is
// built the pools are baked into one map of the whole plate, a texel a metre, so a thousand lamps cost nothing to draw.
// The map holds how far in from its pool's edge a point is (which keeps the edge crisp however close the view comes) and
// the height of the lamp (nothing over it is lit).
export const LAMPS: number[][] = [], lampLight = (x: number, y: number, z: number, r: number) => { LAMPS.push([x, y, z, r]); };
const HMAX = 128;
export function bakeLight({ x0, x1, y0, y1 }: { x0: number, x1: number, y0: number, y1: number }) {
  const w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0), d = new Uint8Array(w * h * 4);
  for (const [x, y, z, r] of LAMPS) {
    const R = r + 2, i0 = Math.max(0, Math.floor(x - x0 - R)), i1 = Math.min(w - 1, Math.ceil(x - x0 + R)), j0 = Math.max(0, Math.floor(y - y0 - R)), j1 = Math.min(h - 1, Math.ceil(y - y0 + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      // (the pool's edge stands at a quarter, so the fall-off runs on past it and filters cleanly)
      const v = 0.25 + 0.75 * (1 - Math.hypot(i + 0.5 + x0 - x, j + 0.5 + y0 - y) / r), k = (j * w + i) * 4; if (v <= 0) continue;
      const b = Math.round(Math.min(1, v) * 255), top = Math.min(255, Math.ceil(z / HMAX * 255)); if (b > d[k]) d[k] = b; if (top > d[k + 1]) d[k + 1] = top; }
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
type Kind = 'face' | 'lit' | 'line';
export function patch(m: any, kind: Kind) {
  m.onBeforeCompile = (s: any) => {
    Object.assign(s.uniforms, U);
    if (kind === 'line') {
      s.vertexShader = VERT + s.vertexShader.replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n vWp = (modelMatrix * vec4(position.y < 0.5 ? instanceStart : instanceEnd, 1.0)).xyz - uO;');
      s.fragmentShader = FRAG + POOL + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= 1.0 - uK * 0.8 * (1.0 - sunlit(vWp + uO + VIEW * (0.08 + uTx)));\n gl_FragColor.rgb += 1.7 * pool(vWp + uO);\n#include <tonemapping_fragment>');
    } else {
      s.vertexShader = VERT + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz - uO;');
      // (a window or a lamp shades like any face by day, and not at all once it is lit)
      s.fragmentShader = FRAG + POOL + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= 1.0 - uK ${kind === 'lit' ? '* uLitK' : ''} * (1.0 - sunOn(vWp));\n${kind === 'lit' ? '' : 'outgoingLight += pool(vWp + uO);\n'}#include <opaque_fragment>`);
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
