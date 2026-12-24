import * as THREE from 'three';
import { hooks, noop, scene } from '../shared';
import { W } from '../kernel/iso';
import { clamp, rand, rng } from '../kernel/math';
import { pose } from '../kernel/part';
import { FILL } from '../theme';
import { EMBER, EMBER_ISLE, RUNS } from '../isles';
import { CABLE, LAVA_PATH, RUN_PATHS, buildCabin, buildEmber, buildPuff, buildSkier, lavaLake, lavaParts } from '../world/ember';
import { hourAt, sim } from './core';
import { FAR, TINY } from './person';
import { Folk, paths, type Place } from './folk';
import { isleEntity } from './places';

// ---- Ember Isle ----
// The gondola runs from eight till six; skiers ride up in its cabins and come down one of three runs, turning as they go,
// the black run fastest. The mountain smokes all the time, and every few minutes it erupts: the siren goes, the lift
// clears, nobody else goes up; then fire and rocks out of the crater and a river of lava down the old flow to the sea.
// The runs are on the other side. When it has cooled the lift starts again.
const { peak:[PX, PY], h:H, village:[VX, VY] } = EMBER, zAt = EMBER_ISLE.z, CABINS = 14, BOMBS = 70;
export function buildEmberSys() {
  const base = buildEmber(), lava = lavaParts(), lake = lavaLake(); scene.add(base, lake, ...lava);
  const V: any = { phase:'quiet', t:0, next:rand(70, 120), n:0, head:0, tail:0 };
  // ---- the smoke: puffs that rise, swell and lean over with the wind; the rocks: one mesh of little shards ----
  const puffs = Array.from({ length:16 }, (_, i) => { const g = buildPuff(i); scene.add(g); return { g, a:i < 8 ? i / 8 : (i - 7.5) / 8, k:0.7 + 0.6 * ((i * 7) % 5) / 5 }; });
  const pos = new Float32Array(BOMBS * 12 * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); const rocks = new THREE.Mesh(geo, (FILL as any).livef); rocks.frustumCulled = false; rocks.raycast = noop; rocks.visible = false; scene.add(rocks);
  const bombs = Array.from({ length:BOMBS }, () => ({ x:0, y:0, z:-99, vx:0, vy:0, vz:0, s:1 }));
  function throwBomb(b: any) { const a = rng() * Math.PI * 2, v = rand(3, 15); Object.assign(b, { x:PX + rand(-4, 4), y:PY + rand(-4, 4), z:H - 4, vx:Math.cos(a) * v, vy:Math.sin(a) * v, vz:rand(26, 52), s:rand(0.5, 1.5) }); }
  function smoke() {
    const w = hooks.weather?.wind?.() ?? { dir:1.2, speed:6 }, wx = -Math.cos(w.dir) * w.speed, wy = -Math.sin(w.dir) * w.speed, big = V.phase === 'erupting' ? 1 : V.phase === 'cooling' ? 1 - V.t / 30 : V.phase === 'tremor' ? 0.35 : 0;
    puffs.forEach((q, i) => { const on = i < 8 + 8 * big, u = (sim.t * (0.045 + 0.05 * big) + q.a) % 1, rise = (55 + 150 * big) * u ** 0.8, s = (3 + 15 * u) * q.k * (0.7 + 1.0 * big) * Math.min(1, (1 - u) * 5); q.g.visible = on && !(FAR && i % 2) && s > 0.4; if (!q.g.visible) return; const drift = 2.4 * u * u * (6 + 10 * u); q.g.position.copy(W(PX + wx * drift * 0.3 + Math.sin(i * 2.4 + sim.t * 0.3) * 4 * u, PY + wy * drift * 0.3 + Math.cos(i * 1.7) * 4 * u, H - 3 + rise)); q.g.scale.set(s, s * 0.86, s); q.g.rotation.y = i + sim.t * 0.05; });
  }
  function erupt(dt: number) {
    V.t += dt;
    switch (V.phase) {
      case 'quiet': if ((V.next -= dt) <= 0) { V.phase = 'tremor'; V.t = 0; } break;
      case 'tremor': if (V.t > 14) { V.phase = 'erupting'; V.t = 0; V.n++; V.head = 0; V.tail = 0; for (const b of bombs) b.z = -99; } break;
      case 'erupting': V.head = Math.min(1, V.head + dt / 22); if (V.t > 40) { V.phase = 'cooling'; V.t = 0; } break;
      case 'cooling': V.head = Math.min(1, V.head + dt / 22); V.tail = Math.min(1, V.t / 26); if (V.t > 30) { V.phase = 'quiet'; V.next = rand(150, 240); V.head = V.tail = 0; } break;
    }
    const hot = V.phase === 'erupting' || V.phase === 'cooling'; lava.forEach((g, i) => { const f = i / lava.length; g.visible = hot && f <= V.head && f >= V.tail && !(V.phase === 'cooling' && (i + Math.floor(sim.t * 2)) % 5 === 0 && V.t > 10); }); lake.visible = hot || V.phase === 'tremor' && sim.t % 1.2 < 0.6;
    // the rocks: up, over, down onto the cone, and up again while it lasts
    const live = V.phase === 'erupting', any = live || bombs.some(b => b.z > 0); rocks.visible = any && !FAR; if (!any) return; let k = 0;
    for (const b of bombs) { if (b.z < 0) { if (live && rng() < dt * 2.2) throwBomb(b); } else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 13 * dt; if (b.z < zAt(b.x, b.y) + 0.2 && b.vz < 0) b.z = -99; }
      const s = b.z < 0 ? 0 : b.s, v = [[b.x, b.z + s, b.y], [b.x + s, b.z - s * 0.6, b.y + s * 0.5], [b.x - s * 0.8, b.z - s * 0.6, b.y + s * 0.6], [b.x, b.z - s * 0.6, b.y - s]]; for (const [a, c, d] of [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]]) for (const i of [a, c, d]) { pos[k++] = v[i][0]; pos[k++] = v[i][1]; pos[k++] = v[i][2]; } } geo.attributes.position.needsUpdate = true;
  }
  const alarm = () => V.phase === 'tremor' || V.phase === 'erupting' || V.phase === 'cooling' && V.t < 12;

  // ---- the gondola and the skiers ----
  const cabins = Array.from({ length:CABINS }, (_, i) => { const g = buildCabin(); scene.add(g); return { g, u:i / CABINS * 2, id:i + 1, riders:0 }; });
  const lift: any = { kind:'gondola', id:'Crater Gondola', groups:cabins.map(c => c.g), pick:[0, 0, -2], v:0, up:0, status() { return alarm() ? 'cleared: the mountain is awake' : this.v > 0.5 ? 'running' : 'closed for the night'; }, info() { return { kind:'Gondola · 14 cabins', title:this.id, status:this.status(), rows:[['Climbs', `${Math.round(CABLE.tops[5] - CABLE.tops[0])} m over ${Math.round(CABLE.L)} m`], ['Hours', '08:00–18:00'], ['Taken up today', String(this.up)]] }; }, readout() { return `crater gondola · ${this.status()}`; } }; for (const c of cabins) c.g.userData.entity = lift;
  const SK = ['Astrid', 'Bruno', 'Celia', 'Dag', 'Edie', 'Florian', 'Greta', 'Hugo', 'Inge', 'Jonas', 'Kaja', 'Lars'], skiers = SK.map((id, i) => { const g = buildSkier(i); scene.add(g); const s: any = { kind:'skier', id, groups:[g], g, pick:[0, 0, 1], st:'base', wait:i * 3 + 1, run:0, s:0, v:0, w:0, runs:0, x:0, y:0, status() { return this.st === 'base' ? 'waiting for a cabin' : this.st === 'lift' ? 'going up in the gondola' : this.st === 'top' ? 'at the top, looking at the crater' : `coming down ${RUNS[this.run][0]}`; }, info() { return { kind:'Skier · Ember Isle', title:id, status:this.status(), rows:[['Run', this.st === 'run' ? `${RUNS[this.run][0]}, ${RUNS[this.run][1]}` : '–'], ['Speed', `${Math.round(this.v * 3.6)} km/h`], ['Runs today', String(this.runs)]] }; }, readout() { return `${id} · ${this.status()}`.toLowerCase(); } }; g.userData.entity = s; return s; });
  function ski(dt: number) {
    const h = hourAt(sim.t), open = h >= 8 && h < 18 && !alarm(); lift.v += clamp((h >= 7.8 && h < 18.4 && V.phase !== 'erupting' ? 4.2 : 0) - lift.v, -dt, dt);
    for (const c of cabins) { c.u = (c.u + lift.v * dt / CABLE.L) % 2; const f = c.u < 1 ? c.u : 2 - c.u, q = CABLE.at(f, c.u < 1 ? 1 : -1); pose(c.g, q[0], q[1], CABLE.h, q[2] + 0.1); c.g.visible = !FAR; }
    for (const s of skiers) { switch (s.st) {
      case 'base': s.v = 0; if ((s.wait -= dt) <= 0) { const c = open && cabins.find(c => c.u < 0.03 && c.riders < 2); if (c) { s.st = 'lift'; s.c = c; c.riders++; lift.up++; } else s.wait = 0.5; } break;
      case 'lift': if (s.c.u >= 1) { s.c.riders = 0; s.st = 'top'; s.wait = rand(2, 7); s.run = rng() < 0.4 ? 0 : rng() < 0.6 ? 1 : 2; s.s = 0; } break;
      case 'top': if ((s.wait -= dt) <= 0) { s.st = 'run'; s.s = 1; s.v = 0; s.ph = rng() * 6; s.wide = rand(2.2, 3.8); s.vmax = [8.5, 11, 13.5][s.run] * rand(0.85, 1.1); } break;
      case 'run': { const P = RUN_PATHS[s.run], left = P.length - s.s, vt = Math.min(s.vmax, 1 + left * 0.7); s.v += clamp(vt - s.v, -7 * dt, 2.8 * dt); s.s += s.v * dt; if (left < 1.2) { s.st = 'base'; s.runs++; s.wait = rand(3, 12); } break; } }
      const out = s.st === 'run' || s.st === 'base' || s.st === 'top'; s.g.visible = out && !FAR; if (!out) continue; const i = skiers.indexOf(s);
      if (s.st === 'run') { const P = RUN_PATHS[s.run], a = P.at(s.s), th = s.s * 0.36 + s.ph, o = Math.sin(th) * s.wide * Math.min(1, s.s / 12, (P.length - s.s) / 12), da = Math.cos(th) * 0.36 * s.wide; s.x = a.x - Math.sin(a.h) * o; s.y = a.y + Math.cos(a.h) * o; const dir = a.h + Math.atan(da) * 0.8; pose(s.g, s.x, s.y, dir, zAt(s.x, s.y) + 0.62); s.g.rotation.order = 'YXZ'; s.g.rotation.x = Math.sin(th) * -0.32; }
      else { const [bx, by] = s.st === 'top' ? [EMBER.top[0] - 5 + (i % 4) * 2, EMBER.top[1] + 9 + Math.floor(i / 4) * 1.6] : [EMBER.base[0] - 8 + (i % 6) * 1.5, EMBER.base[1] + 8 + Math.floor(i / 6) * 1.6]; s.x = bx; s.y = by; pose(s.g, bx, by, s.st === 'top' ? 2.4 : -Math.PI / 2, zAt(bx, by) + 0.1); s.g.rotation.x = 0; } }
  }
  // ---- the village ----
  const at = (dx: number, dy: number) => [VX + dx, VY + dy], route = paths([[at(-10, 40), at(-10, 18)], [at(-10, 18), at(-6, 6)], [at(-6, 6), at(16, 7)], [at(-6, 6), at(-20, 3)], [at(16, 7), at(19, -5)]]), vill: Place = { id:'ember', kind:'Ember Isle', route, gate:at(-10, 40), hours:[7, 23], spots:[{ p:at(-6, 5), name:'the square', say:'thawing out with a chocolate', h:-Math.PI / 2, t:[10, 20], w:2 }, { p:at(18, -4), name:'the lift', say:'watching the skiers come in', h:-1, w:2 }, { p:at(-19, 2), name:'the lodge', say:'reading the avalanche board', h:-Math.PI / 2 }, { p:at(-10, 37), name:'the jetty', say:'looking back up at the smoke', h:-0.9, w:2 }] };
  const folk = ['N. Halvorsen', 'P. Eriksen', 'R. Sundby', 'T. Aalto'].map(id => new Folk(id, 'newhaven', vill));
  const volcano: any = isleEntity(base, { id:'Mount Ember', kind:'Volcano · and a ski hill', box:[PX - 60, PX + 60, PY - 60, PY + 60], z:[60, H], status:() => ({ quiet:'quiet, and smoking', tremor:'tremors: the siren is sounding', erupting:'erupting!', cooling:'the lava is cooling' } as any)[V.phase], rows:() => [['Height', `${H} m`], ['Eruptions', String(V.n)], ['Lava runs', 'down the east side, to the sea'], ['Runs', RUNS.map(r => `${r[0]} (${r[1]})`).join(', ')], ['Snow', 'above 46 m, and all down the runs']], actions:() => V.phase === 'quiet' ? [['Wake it', () => { V.next = 0; }]] : [] }, [
    { id:'Ember Village', kind:'Ski village', box:[VX - 32, VX + 32, VY - 10, VY + 20], z:[0.5, 12], status:() => alarm() ? 'everyone is outside, watching' : 'snowed in, happily', rows:[['Chalets', '8'], ['Reached', 'by boat']] }, { id:'Crater View', kind:'Top station', box:[EMBER.top[0] - 8, EMBER.top[0] + 8, EMBER.top[1] - 6, EMBER.top[1] + 6], z:[zAt(EMBER.top[0], EMBER.top[1]) - 3, zAt(EMBER.top[0], EMBER.top[1]) + 9], status:'warm soup, cold wind', rows:[['Height', `${Math.round(zAt(EMBER.top[0], EMBER.top[1]))} m`]] }]); volcano.kind = 'volcano';
  return { base, V, peeks:[], entities:() => [volcano, ...volcano.buildings, lift, ...skiers, ...folk], vehicles:() => [], update(dt: number) { erupt(dt); smoke(); ski(dt); }, detail() { if (TINY) rocks.visible = rocks.visible && !FAR; } };
}
