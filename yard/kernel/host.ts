import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { noop } from '../shared';
import { FILL, LINE } from '../theme';
import { CASTS, CAST_LAYER } from './light';
import type { Part } from './part';

// ---- a host: many small moving figures in a handful of draw calls ----
// Two armies are a couple of hundred limbs, shields and spears that all move every frame; as groups of their own they
// would be a thousand draw calls. Here each piece is a Part used as a stamp: every frame the stamps are put down where
// they belong (put, with a matrix) into one mesh a fill and one a line, however many there are.
type Bank = { arr: Float32Array, n: number, obj: any, attr: any };
export class Host {
  g = new THREE.Group(); fills: Record<string, Bank> = {}; lines: Record<string, Bank> = {}; stamps: Record<string, { f: [string, number[]][], l: [string, number[]][] }> = {};
  constructor(parts: Record<string, Part>, tris: number, segs: number) {
    for (const k in parts) { const p = parts[k] as any; this.stamps[k] = { f:Object.entries(p.fill) as any, l:Object.entries(p.lines) as any };
      for (const [f] of this.stamps[k].f) if (!this.fills[f]) { const arr = new Float32Array(tris * 9), geo = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(arr, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', attr); const m = new THREE.Mesh(geo, (FILL as any)[f]); m.userData.fill = f; m.frustumCulled = false; if (CASTS.has(f)) m.layers.enable(CAST_LAYER); this.g.add(m); this.fills[f] = { arr, n:0, obj:m, attr }; }
      for (const [f] of this.stamps[k].l) if (!this.lines[f]) { const geo = new LineSegmentsGeometry().setPositions(new Float32Array(segs * 6)), data = (geo.attributes.instanceStart as any).data; data.setUsage(THREE.DynamicDrawUsage); const l = new LineSegments2(geo, (LINE as any)[f]); l.userData.line = f; l.frustumCulled = false; l.raycast = noop; this.g.add(l); this.lines[f] = { arr:data.array, n:0, obj:l, attr:data }; } }
  }
  begin() { for (const b of [...Object.values(this.fills), ...Object.values(this.lines)]) b.n = 0; }
  put(name: string, m: THREE.Matrix4, lines = true) {
    const s = this.stamps[name], e = m.elements, lay = (b: Bank, a: number[]) => { const o = b.arr; let n = b.n; if (n + a.length > o.length) return; for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; o[n++] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[n++] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[n++] = e[2] * x + e[6] * y + e[10] * z + e[14]; } b.n = n; };
    for (const [k, a] of s.f) lay(this.fills[k], a); if (lines) for (const [k, a] of s.l) lay(this.lines[k], a);
  }
  end() { for (const b of Object.values(this.fills)) { b.obj.geometry.setDrawRange(0, b.n / 3); b.obj.visible = b.n > 0; b.attr.needsUpdate = true; } for (const b of Object.values(this.lines)) { b.obj.geometry.instanceCount = b.n / 6; b.obj.visible = b.n > 0; b.attr.needsUpdate = true; } }
}
