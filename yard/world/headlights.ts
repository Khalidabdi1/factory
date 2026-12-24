import * as THREE from 'three';
import { noop } from '../shared';

// The headlights' reach: on the road in front of everything that drives after dark, two flat fans of light, a long faint
// one and a short brighter one, all of them one mesh and one draw call. Not drawn by day, nor from so far out that a car
// is a few pixels long.
const MAX = 260, FANS = [[0.75, 2.9, 13, 0.012], [0.6, 1.7, 7, 0.03]];   // half width at the car, at the end, reach, strength
export function buildHeadlights() {
  const pos = new Float32Array(MAX * FANS.length * 6 * 3), col = new Float32Array(pos.length), geo = new THREE.BufferGeometry();
  const P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), C = new THREE.BufferAttribute(col, 3);
  for (let i = 0; i < col.length; i++) col[i] = FANS[Math.floor(i / 18) % FANS.length][3];
  geo.setAttribute('position', P); geo.setAttribute('color', C);
  const mat = new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'headlights'; mesh.frustumCulled = false; mesh.raycast = noop; mesh.visible = false; mesh.renderOrder = 1;
  return { mesh, update(dt: number, cars: any[], lit: number, far: boolean) {
    mesh.visible = lit > 0.02 && !far; if (!mesh.visible) return;
    mat.color.setScalar(lit); let n = 0, k = 0;
    for (const v of cars) {
      // (standing for a while, at a dock or in the police yard, a driver switches them off)
      const f = v.front, g = v.groups?.[0]; v.idleT = v.v > 0.05 ? 0 : (v.idleT ?? 9) + dt;
      if (!f || v.parked || v.idleT > 8 || !g?.visible || n >= MAX) continue; n++;
      const c = Math.cos(f.h), s = Math.sin(f.h), z = (v.path?.zs ? v.path.zs(v.s) : g.position.y) + 0.07;
      for (const [w0, w1, len] of FANS) {
        const ze = v.path?.zs ? v.path.zs(v.s + len) + 0.07 : z, at = (d: number, w: number) => { pos[k++] = f.x + c * d - s * w; pos[k++] = d ? ze : z; pos[k++] = f.y + s * d + c * w; };
        at(0, -w0); at(len, -w1); at(len, w1); at(0, -w0); at(len, w1); at(0, w0);
      }
    }
    geo.setDrawRange(0, k / 3); P.needsUpdate = true;
  } };
}
