import { rand, rng } from '../kernel/math';
import { Site, dedupe } from '../kernel/graph';
import { hourAt, sim } from './core';
import { Person } from './person';

// ---- people out on the islands ----
// A place's paths as a graph (straight lengths, split wherever another ends on them), the spots along them people stop at,
// and the people who go from one to the next. Like Millbrook's villagers, but with nothing to do but be there: they come
// out when the place opens, choose where to go next by its weight (which may turn on the hour), wait there a while with
// something to say for themselves, and go in by the gate when it shuts.
export type Spot = { p: number[], name: string, say: string, t?: [number, number], h?: number, w?: number | (() => number), sit?: 'ground' | number };
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function paths(segs: number[][][]) {
  const ends = segs.flat(), split: number[][][] = [];
  for (const [a, b] of segs) {
    const L = dist(a, b), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    const cuts = ends.map(p => [(p[0] - a[0]) * ux + (p[1] - a[1]) * uy, Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux), p] as [number, number, number[]]).filter(([t, off]) => off < 0.05 && t > 0.05 && t < L - 0.05).sort((p, q) => p[0] - q[0]).map(c => c[2]);
    const pts = [a, ...cuts, b]; for (let i = 1; i < pts.length; i++) split.push([pts[i - 1], pts[i]]);
  }
  const nodes: Record<string, number[]> = {}, key = (p: number[]) => { const k = `${p[0].toFixed(2)}|${p[1].toFixed(2)}`; nodes[k] = p; return k; };
  const net = new (Site as any)({ name:'paths', nodes, segs:split.map(([a, b]) => [key(a), key(b)]) });
  return (a: number[], b: number[]) => dedupe([a, ...net.route(net.at(a[0], a[1]), net.at(b[0], b[1])), b]) as number[][];
}
export type Place = { id: string, kind: string, route: (a: number[], b: number[]) => number[][], spots: Spot[], gate: number[], hours: [number, number], shut?: () => boolean };
export class Folk extends Person {
  [k: string]: any;
  constructor(id: string, look: string, place: Place, o: any = {}) {
    const s = place.spots[Math.floor(rng() * place.spots.length)];
    super({ look, id, x:s.p[0], y:s.p[1], speed:rand(1.0, 1.4), ...o }); this.place_ = place; this.seen = 0; this.label = s.say; this.wait(rand(0, 12), s.say);
  }
  open() { const h = hourAt(sim.t), [a, b] = this.place_.hours; return h >= a && h < b && !this.place_.shut?.(); }
  think() {
    const P = this.place_ as Place;
    if (!this.open()) { if (!this.inside) { this.inside = true; this.walk(P.route([this.x, this.y], P.gate), 'heading off').then((p: Folk) => { p.hidden = true; }); } else this.wait(rand(4, 9), 'away'); return; }
    if (this.inside) { this.inside = false; this.hidden = false; this.x = P.gate[0]; this.y = P.gate[1]; }
    // (near is likelier than far: a day is six minutes, and walking is real speed)
    const ws = P.spots.map(s => (s === this.at ? 0 : (typeof s.w === 'function' ? s.w() : s.w ?? 1)) / (1 + dist(s.p, [this.x, this.y]) / 45));
    let r = rng() * ws.reduce((a, b) => a + b, 0), i = 0; while (i < ws.length - 1 && (r -= ws[i]) > 0) i++;
    const s = P.spots[i], off = [s.p[0] + rand(-0.9, 0.9), s.p[1] + rand(-0.9, 0.9)]; this.at = s;
    this.walk(P.route([this.x, this.y], off), `walking to ${s.name}`); if (s.h !== undefined) this.face(s.h);
    if (s.sit !== undefined) this.then((p: Folk) => p.sitOn(s.sit === 'ground' ? { ground:true } : { z:s.sit }));
    this.wait(rand(...(s.t ?? [5, 12])), s.say).then((p: Folk) => { p.seen++; if (p.sit) p.standUp(); });
  }
  info() { return { kind:`${this.role ?? 'Visitor'} · ${this.place_.kind}`, title:this.id, status:this.status(), rows:[['Here to see', this.at?.name ?? 'the island'], ['Stops so far', String(this.seen)], ...(this.extra ?? [])] as [string, string][] }; }
}
