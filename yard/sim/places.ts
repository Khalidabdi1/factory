import * as THREE from 'three';
import { W } from '../kernel/iso';

// ---- cards for what stands on an island ----
// An island's buildings are drawn into one part, so a click on it asks which of them was hit: the first whose box (in
// plan, and up to its height) holds the point, or the island itself. Each has a card, and a box for its reticle.
export type Row = [string, string];
export type Card = { id: string, kind: string, box: number[], z?: [number, number], status: string | (() => string), rows: Row[] | (() => Row[]), actions?: () => [string, () => void][] };
export function building(c: Card) {
  const [x0, x1, y0, y1] = c.box, [z0, z1] = c.z ?? [0, 12], st = () => typeof c.status === 'function' ? c.status() : c.status;
  return { kind:'building', id:c.id, card:c, groups:[] as THREE.Object3D[], pick:[(x0 + x1) / 2, y1, (z0 + z1) / 2], bbox:new THREE.Box3(W(x0, y0, z0), W(x1, y1, z1)),
    info() { return { kind:c.kind, title:c.id, status:st(), rows:typeof c.rows === 'function' ? c.rows() : c.rows, actions:c.actions?.() }; }, readout() { return `${c.id} · ${st()}`.toLowerCase(); } };
}
export function isleEntity(g: THREE.Object3D, c: Card, cards: Card[]) {
  const all = cards.map(building), me: any = building(c); me.groups = [g]; me.kind = 'isle'; me.buildings = all;
  me.resolve = (p: THREE.Vector3) => all.find(b => { const [x0, x1, y0, y1] = b.card.box, z = b.card.z ?? [0, 12]; return p.x > x0 - 0.6 && p.x < x1 + 0.6 && p.z > y0 - 0.6 && p.z < y1 + 0.6 && p.y > z[0] + 0.1 && p.y < z[1] + 3; });
  g.userData.entity = me; return me;
}
