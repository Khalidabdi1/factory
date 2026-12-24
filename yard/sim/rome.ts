import * as THREE from 'three';
import { hooks, scene } from '../shared';
import { W } from '../kernel/iso';
import { clamp, rand, rng } from '../kernel/math';
import { Path } from '../kernel/path';
import { Part, pose } from '../kernel/part';
import { ROME } from '../isles';
import { SEA_Z } from '../layout';
import { buildAqueduct, buildCorbita, buildRomeGround, buildTrireme, caveaCrowd, colosseum80, colosseumCut, colosseumNow, NEAR } from '../world/rome';
import { flat, lcg, oval } from '../world/isle';
import { hourAt, sim } from './core';
import { FAR, Person } from './person';
import { Folk, paths, type Place } from './folk';
import { isleEntity } from './places';

// ---- Isola Romana, its games and its harbour ----
// The Colosseum keeps two times, and its card changes between them. In AD 80 the games run from nine: pairs of gladiators
// come out of the west gate, salute the emperor, and fight till one of them goes down, raises a finger, and is spared (the
// crowd here always turns its thumbs that way). In the afternoon the sluices open, the arena floods, and four small
// galleys fight a sea battle on it. Today there are visitors with backpacks instead, and the passages open to the sky.
const { c:[CX, CY], a:A, b:B, z1:Z1, z0:Z0, arena:[AA, AB], quay:Q } = ROME, TAU = Math.PI * 2;
const MEN: [string, string, string][] = [['Priscus', 'murmillo', 'great shield and short sword'], ['Verus', 'thraex', 'small shield and curved blade'], ['Spiculus', 'secutor', 'smooth helmet, great shield'], ['Carpophorus', 'retiarius', 'net and trident']];

class Gladiator extends Person {
  [k: string]: any;
  constructor(i: number) {
    const [id, type, arms] = MEN[i]; super({ look:'gladiator', id, x:CX - AA - 1, y:CY - 3 + i * 1.6, h:0, speed:2.4 });
    Object.assign(this, { i, type, kit:arms, bouts:0, wins:0, spared:0, hidden:true, label:'under the stands' });
    const sw = new Part(); if (type === 'retiarius') sw.box(-0.03, -0.03, -1.9, 0.06, 0.06, 2.2, 'kb').box(-0.03, -0.24, -1.95, 0.05, 0.48, 0.05, 'kb').box(-0.03, -0.24, -2.3, 0.05, 0.05, 0.36, 'kb').box(-0.03, 0.19, -2.3, 0.05, 0.05, 0.36, 'kb'); else sw.box(-0.04, -0.03, -1.35, 0.08, 0.06, 0.74, 'kb').box(-0.05, -0.14, -0.68, 0.1, 0.28, 0.06, 'kb');
    this.arms[1].add(sw.build('weapon'));
    const sh = new Part(); if (type === 'retiarius') { for (let k = 0; k < 5; k++) sh.seg('line', W(0.3, 0.5, 0.95), W(0.55 - k * 0.12, 0.75 - k * 0.08, 0.25)); } else if (type === 'thraex') sh.box(0.4, -0.08, 0.72, 0.08, 0.6, 0.62, 'kb'); else sh.box(0.4, -0.14, 0.3, 0.1, 0.72, 1.15, 'kb').box(0.5, 0.15, 0.75, 0.08, 0.14, 0.2, 'nb');
    if (type === 'murmillo') sh.box(-0.16, -0.03, 1.72, 0.34, 0.06, 0.22, 'nb'); this.group.add(sh.build('shield'));
  }
  update(dt: number) {
    if (!this.duel) return super.update(dt);
    // on guard: shield up, the sword arm drawn back and thrust when he lunges
    this.phase += dt * (3 + 5 * this.duel.push); const sw = Math.sin(this.phase) * 0.35; this.legs[0].rotation.z = 0.25 + sw * 0.6; this.legs[1].rotation.z = -0.25 - sw * 0.6;
    for (const l of this.legs) l.visible = true; this.sitLegs.visible = false; this.umbrella.visible = false; this.box.visible = false;
    this.arms[0].rotation.z = 1.0; this.arms[1].rotation.z = 0.75 + 0.95 * this.duel.push + 0.1 * Math.sin(this.phase * 0.7); this.v = 0.6; this.place();
  }
  info() { return { kind:`Gladiator · ${this.type}`, title:this.id, status:this.status(), rows:[['Fights with', this.kit], ['Bouts', String(this.bouts)], ['Won', String(this.wins)], ['Spared', `${this.spared} ${this.spared === 1 ? 'time' : 'times'}`]] as [string, string][] }; }
}

export function buildRomeSys() {
  const ground = buildRomeGround(), aqueduct = buildAqueduct(); scene.add(ground, aqueduct);
  // ---- the Colosseum: a group of what stands closed (either time), what is seen opened (likewise), the crowd ----
  const G = new THREE.Group(), shell = new THREE.Group(), then = colosseum80(); G.name = 'colosseum'; shell.add(then); G.add(shell); scene.add(G);
  let cut: THREE.Group | null = null, cutThen: THREE.Group, now: THREE.Group | null = null, open = false;
  const crowd = caveaCrowd(() => true); shell.add(crowd); let crowdCut: THREE.Group;
  const water = new Part(); flat(water, 'sea', oval(0, 0, AA + 2.2, AB + 2.2, 72), 0); { const r = lcg(44); for (let i = 0; i < 90; i++) { const t = r() * TAU, k = Math.sqrt(r()) * 0.92, x = AA * k * Math.cos(t), y = AB * k * Math.sin(t); water.seg('detail', W(x, y, 0.04), W(x + 1.6, y, 0.04)); } }
  const waterG = water.build('naumachia'); pose(waterG, CX, CY, 0, Z1 + 0.5); waterG.visible = false; G.add(waterG);
  const tri = buildTrireme(), galleys = [0, 1, 2, 3].map(() => { const g = tri.g.clone(); g.scale.setScalar(0.27); g.visible = false; g.traverse(o => { if (o.name === 'furled') o.visible = false; }); G.add(g); return g; });

  const games: any = { state:'shut', pair:null, t:0, next:0, flood:0, cheer:0, done:0, last:'' };
  const col: any = { kind:'colosseum', id:'Colosseum', groups:[G], pick:[CX, CY + B, Z1 + 20], now:false,
    status() { return this.now ? (night() ? 'floodlit · closed' : 'a ruin · open to visitors') : games.state === 'shut' ? 'the gates open at nine' : games.state === 'sea' ? 'a sea battle on the flooded arena' : games.state === 'flood' ? 'the sluices are open' : games.state === 'drain' ? 'draining the arena' : games.pair ? `${games.pair.a.id} against ${games.pair.b.id}` : 'between bouts'; },
    info() {
      const rows: [string, string][] = this.now ? [['Opened', 'AD 80, by Titus'], ['Standing', 'about a third: the north wall to its full height'], ['Lost to', 'earthquakes, and builders after stone'], ['Under the floor', 'two storeys of cages, lifts and passages']]
        : [['Opened', 'this year, by Titus'], ['Size', '188 by 156 m, 48 m high · 80 arches'], ['In the seats', games.state === 'shut' ? 'nobody yet' : 'about 50,000'], ['Bouts today', String(games.done)], ...(games.last ? [['Last bout', games.last] as [string, string]] : []), ['Afternoon', 'the arena is flooded for a sea battle at two']];
      return { kind:this.now ? 'Amphitheatre · today' : 'Amphitheatre · AD 80', title:this.id, status:this.status(), rows, actions:[[this.now ? 'See it in AD 80' : 'See it today', () => this.turn(!this.now)], ['Look inside', () => hooks.lookInside(this)]] }; },
    readout() { return `colosseum · ${this.now ? 'today' : 'ad 80'} · ${this.status()}`; },
    peeked(on: boolean) { open = on; },
    turn(v: boolean) { this.now = v; if (v && !now) { now = colosseumNow(); now.traverse(o => { o.userData.entity ??= undefined; }); G.add(now); } if (now) now.visible = v; then.visible = !v; if (cutThen) cutThen.visible = !v; stop(); swap(); } };
  const night = () => { const h = hourAt(sim.t); return h < 6.5 || h > 19.5; };
  G.userData.entity = col; G.userData.peek = { shell, box:[CX - A, CX + A, CY - B, CY + B], z:[Z1, Z1 + 40], hides:() => false,
    section() { cut = new THREE.Group(); cutThen = colosseumCut(); crowdCut = caveaCrowd(i => !NEAR(i)); cut.add(cutThen, crowdCut); cutThen.visible = !col.now; return { cut, inside:new THREE.Group(), spots:null }; } };

  // ---- the men of the arena ----
  const men = MEN.map((_, i) => new Gladiator(i)), gate = (i: number) => [CX - AA + 1, CY + (i ? 1.4 : -1.4)];
  const referee: any = new Person({ look:'roman', id:'Paternus, referee', x:gate(0)[0], y:CY, h:0, speed:2.1 }); referee.hidden = true; referee.info = () => ({ kind:'Summa rudis · the referee', title:referee.id, status:referee.label, rows:[['Carries', 'a long staff, to part them'], ['Once', 'fought himself, and was given the wooden sword']] });
  const others = () => [...men, referee];
  function stop() { for (const m of others()) { m.steps = []; m.duel = null; m.standUp(); m.hidden = true; [m.x, m.y] = gate(0); } Object.assign(games, { state:'shut', pair:null, flood:0, cheer:0 }); }
  function pair() {
    const free = [...men].sort((p, q) => p.bouts - q.bouts || p.i - q.i), a = free[0], b = free[1]; games.pair = { a, b, step:'enter', t:0, c:[CX - 2, CY - 9], turn:rng() * TAU, w:rng() < 0.5 ? 1 : -1, len:rand(16, 26), lunge:1.5 };
    [a, b].forEach((m, i) => { m.hidden = false; [m.x, m.y] = gate(i); m.walk([[CX - 6 + i * 6, CY - 9]], 'coming out onto the sand').face(-Math.PI / 2).then(() => { m.ready = true; m.label = 'saluting the emperor'; m.stance = 'hands'; }); m.ready = false; m.bouts++; });
    referee.hidden = false; [referee.x, referee.y] = gate(0); referee.walk([[CX - 3, CY - 4]], 'walking out with them').face(-Math.PI / 2);
  }
  function bout(dt: number) {
    const p = games.pair, { a, b } = p; p.t += dt;
    switch (p.step) {
      case 'enter': if (a.ready && b.ready) { p.step = 'salute'; p.t = 0; } break;
      case 'salute': if (p.t > 2.6) { p.step = 'fight'; p.t = 0; a.stance = b.stance = null; a.duel = { push:0 }; b.duel = { push:0 }; a.label = `fighting ${b.id}`; b.label = `fighting ${a.id}`; referee.label = 'watching the bout'; } break;
      case 'fight': {
        // round each other at a sword's length, closing when one of them lunges
        p.turn += dt * 0.5 * p.w; if ((p.lunge -= dt) <= 0) { p.lunge = rand(0.9, 2.4); p.by = rng() < 0.5 ? a : b; p.by.duel.k = 1; if (rng() < 0.3) p.w = -p.w; }
        for (const m of [a, b]) { m.duel.k = Math.max(0, (m.duel.k ?? 0) - dt * 2.2); m.duel.push = Math.sin(Math.min(1, m.duel.k) * Math.PI); }
        const r = 1.5 - 0.45 * Math.max(a.duel.push, b.duel.push), cx = CX - 2 + 12 * Math.sin(sim.t * 0.11), cy = CY - 11 + 4 * Math.sin(sim.t * 0.17), k = 1 - Math.exp(-dt * 3);
        p.c[0] += (cx - p.c[0]) * k * 0.3; p.c[1] += (cy - p.c[1]) * k * 0.3;
        for (const [m, s] of [[a, 1], [b, -1]] as [any, number][]) { const tx = p.c[0] + r * Math.cos(p.turn) * s, ty = p.c[1] + r * Math.sin(p.turn) * s; m.x += (tx - m.x) * k; m.y += (ty - m.y) * k; const o = m === a ? b : a; m.h = Math.atan2(o.y - m.y, o.x - m.x); m.place(); }
        if (!referee.steps.length && Math.hypot(referee.x - p.c[0], referee.y - p.c[1]) > 6.5) referee.walk([[p.c[0] + 3.2, p.c[1] + 3.4]], 'keeping up with them');
        if (p.t > p.len) { const lost = rng() < 0.5 ? a : b, won = lost === a ? b : a; Object.assign(p, { step:'down', t:0, lost, won }); a.duel = b.duel = null; lost.sitOn({ ground:true }); lost.label = 'down, a finger raised'; won.label = 'standing over him'; referee.label = 'staff between them'; }
        break; }
      case 'down': if (p.t > 3.2) { p.step = 'verdict'; p.t = 0; games.cheer = 4; p.lost.spared++; p.won.wins++; games.done++; games.last = `${p.won.id} beat ${p.lost.id}, who was spared`; p.lost.label = 'spared'; p.won.label = 'the winner, palm in hand'; p.won.stance = 'hands'; } break;
      case 'verdict': if (p.t > 4.4) { p.step = 'out'; p.lost.standUp(); p.won.stance = null; for (const m of [a, b, referee]) { m.steps = []; m.walk([gate(m === b ? 1 : 0)], 'going in under the stands').then(() => { m.hidden = true; m.label = 'under the stands'; }); } } break;
      case 'out': if (a.hidden && b.hidden && referee.hidden) { games.pair = null; games.next = rand(4, 8); } break;
    }
  }
  function play(dt: number) {
    const h = hourAt(sim.t), day = !col.now && h >= 9 && h < 18.2, sea = h >= 14 && h < 17; games.cheer = Math.max(0, games.cheer - dt);
    switch (games.state) {
      case 'shut': if (day) { games.state = 'bouts'; games.next = 3; if (h < 10) games.done = 0; } break;
      case 'bouts': if (games.pair) bout(dt); else if (!day) games.state = 'shut'; else if (sea) games.state = 'flood'; else if ((games.next -= dt) <= 0) pair(); break;
      case 'flood': games.flood = Math.min(1, games.flood + dt / 9); if (games.flood === 1) { games.state = 'sea'; games.cheer = 4; } break;
      case 'sea': games.t += dt; if (games.t % 13 < dt) games.cheer = 2.5; if (!sea || !day) games.state = 'drain'; break;
      case 'drain': games.flood = Math.max(0, games.flood - dt / 9); if (games.flood === 0) games.state = day ? 'bouts' : 'shut'; break;
    }
    const wet = games.flood > 0.01 && !col.now; waterG.visible = wet; if (wet) { const k = 0.2 + 0.8 * games.flood; waterG.scale.set(k, 1, k); waterG.position.y = Z1 + 0.1 + 0.4 * games.flood; }
    galleys.forEach((g, i) => { g.visible = wet && games.flood === 1; if (!g.visible) return; const s = i % 2 ? -1 : 1, t = sim.t * 0.11 * s + i * Math.PI / 2, r = i % 2 ? 0.44 : 0.74, x = AA * r * Math.cos(t), y = AB * r * Math.sin(t); pose(g, CX + x, CY + y, Math.atan2(AB * r * Math.cos(t) * s, -AA * r * Math.sin(t) * s), Z1 + 0.62 + 0.05 * Math.sin(sim.t * 2 + i));
      for (const o of g.children) if (o.name === 'oars') { o.position.x = Math.sin(sim.t * 3 + i) * 0.8; o.position.y = Math.cos(sim.t * 3 + i) * 0.3; } });
    const seated = !col.now && games.state !== 'shut', up = games.cheer > 0 ? Math.abs(Math.sin(sim.t * 7)) * 0.4 * Math.min(1, games.cheer) : 0; crowd.visible = seated; crowd.position.y = up; if (crowdCut) { crowdCut.visible = seated; crowdCut.position.y = up; }
  }

  // ---- the people of the island, then and now ----
  const ring = Array.from({ length:20 }, (_, i) => { const t = i / 20 * TAU; return [CX + (A + 5.4) * Math.cos(t), CY + (B + 5.4) * Math.sin(t)]; }), south = ring[5];
  const route = paths([...ring.map((p, i) => [p, ring[(i + 1) % 20]]), [south, [1148, 713]], [[1148, 713], [1168, 713]], [[1056, 713], [1148, 713]], [[1168, 713], [1278, 713]], [[1168, 713], [1168, 740]], [[1168, 740], [1168, 762]], [[1060, 762], [1168, 762]], [[1168, 762], [1278, 762]], [[1168, 740], [1194, 740]], [[1194, 740], [1276, 740]], [[1262, 713], [1262, 666]], ]);
  const V = -Math.PI / 2, spots = [{ p:[1067, 711], name:'the temple', say:'at the temple steps', h:V }, { p:[1168, 706], name:'the arch', say:'under the arch of Titus', h:V }, { p:[1225, 713], name:'the portico', say:'in the shade of the portico', h:V }, { p:[1262, 670], name:'the fountain', say:'drawing water at the fountain', h:V },
    { p:ring[4], name:'the Colosseum', say:'looking up at the arches', h:V, t:[8, 16] as [number, number] }, { p:ring[6], name:'the Colosseum', say:'queueing at gate XXXII', h:V, w:2 }, { p:ring[2], name:'the east gate', say:'by the gate of the gladiators', h:Math.PI }, { p:ring[8], name:'the west side', say:'walking round the outside' }];
  const old: Place = { id:'rome', kind:'Isola Romana, AD 80', route, gate:[1060, 762], hours:[6.5, 21], shut:() => col.now, spots:[...spots, { p:[1212, 741], name:'the market', say:'haggling over figs', h:Math.PI / 2, w:3 }, { p:[1240, 741], name:'the market', say:'tasting the olives', h:Math.PI / 2, w:2 }, { p:[1148, 765], name:'the jars on the quay', say:'counting amphorae', h:V, w:2 }, { p:[1100, 768], name:'the quay', say:'watching the ships', h:Math.PI / 2, w:2 }] };
  const today: Place = { id:'romeNow', kind:'Isola Romana, today', route, gate:[1276, 762], hours:[7.5, 20], shut:() => !col.now, spots:[...spots.map(s => ({ ...s, say:({ 'the temple':'photographing the temple', 'the arch':'reading the inscription', 'the portico':'having a coffee in the portico', 'the fountain':'filling a bottle at the fountain', 'the east gate':'following a guide with an umbrella', 'the west side':'taking the long way round' } as any)[s.name] ?? (s.h === V && s.w ? 'in the line for tickets' : 'photographing the arches') })), { p:[1130, 768], name:'the quay', say:'waiting for the boat', h:Math.PI / 2, w:2 }] };
  const R = ['Livia', 'Cassius', 'Marcus', 'Drusilla', 'Titus Flavius', 'Octavia', 'Gaius', 'Aurelia', 'Septimus', 'Junia'], T = ['E. Whitlock', 'B. Marsh', 'H. Okonkwo', 'C. Lindgren', 'P. Adeyemi', 'F. Castell', 'N. Harker', 'S. Boyd'];
  const romans = R.map(id => new Folk(id, 'roman', old, { role:'Citizen' })), tourists = T.map(id => new Folk(id, 'walker', today));
  function swap() { for (const [list, on] of [[romans, !col.now], [tourists, col.now]] as [Folk[], boolean][]) for (const p of list) { p.steps = []; if (p.sit) p.standUp(); const go = on && p.open(); p.hidden = p.inside = !go; if (go) { const s = p.place_.spots[Math.floor(rng() * p.place_.spots.length)]; [p.x, p.y] = s.p; p.wait(rand(1, 9), s.say); } else p.wait(2, 'away'); p.place(); } }
  swap();

  // ---- the trireme on patrol, the merchantman with her jars ----
  const PT = new Path([[1160, 776.4], [1204, 776.4], [1214, 800], [1186, 828], [1168, 852], [1190, 874], [1786, 872], [1786, 886], [1040, 886], [1040, 866], [1140, 858], [1152, 822], [1116, 792], [1124, 776.4], [1160, 776.4]], 14, true);
  const PC = new Path([[1086, 775.6], [1126, 775.6], [1156, 804], [1174, 846], [1174, 960], [1160, 960], [1160, 850], [1130, 806], [1074, 790], [1066, 775.6], [1086, 775.6]], 13, true);
  const ship = (o: any) => { const s: any = { s:0, v:0, h:0, wait:rand(12, 30), trips:0, ...o, kind:'ship', groups:[o.g], pick:[0, 0, 5], route() { return { path:this.path, s:this.s, closed:true, next:null }; }, readout() { return `${this.id} · ${this.status()}`.toLowerCase(); } }; o.g.userData.entity = s; scene.add(o.g); return s; };
  const trireme = ship({ id:'Victoria', g:tri.g, path:PT, vmax:5.2, status() { return this.wait > 0 ? 'at the quay, oars in' : this.sail ? 'under sail and oar, on patrol' : 'rowing'; },
    info() { return { kind:'Trireme · the emperor’s fleet', title:this.id, status:this.status(), rows:[['Oars', '144, in three banks'], ['Speed', `${Math.round(this.v * 1.94)} kn`], ['Patrols', String(this.trips)], ['At the bow', 'a bronze ram']] }; } });
  const corbita = ship({ id:'Fortuna', g:buildCorbita(), path:PC, vmax:3.4, status() { return this.wait > 0 ? 'unloading jars at the horrea' : this.y > 900 ? 'out of sight' : 'under tow of the wind'; },
    info() { return { kind:'Merchantman · a corbita', title:this.id, status:this.status(), rows:[['Cargo', '900 amphorae: oil, wine, fish sauce'], ['Speed', `${Math.round(this.v * 1.94)} kn`], ['Voyages', String(this.trips)]] }; } });
  function sail(s: any, dt: number, stay: number) {
    if (s.wait > 0) { s.wait -= dt; s.v = 0; } else { const left = s.path.length - s.s, vt = Math.min(s.vmax, 0.4 + Math.sqrt(2 * 0.12 * left)); s.v += clamp(vt - s.v, -0.5 * dt, 0.25 * dt); s.s += s.v * dt; if (left < 0.4) { s.s = 0; s.wait = stay; s.trips++; } }
    const a = s.path.at(s.s); s.x = a.x; s.y = a.y; s.h = a.h; pose(s.g, a.x, a.y, a.h, SEA_Z + 0.1 + 0.07 * Math.sin(sim.t * 1.3 + s.vmax)); s.g.rotation.x = 0.012 * Math.sin(sim.t * 0.9 + s.vmax);
  }
  const lite = (s: any) => { for (const o of s.g.children) if (o.name === 'oars' || o.name === 'furled') o.visible = !FAR; };

  // ---- the cards ----
  const isle = isleEntity(ground, { id:'Isola Romana', kind:'Island · Roman', box:[1030, 1306, 450, 772], status:() => col.now ? 'as it is today' : 'as it was in AD 80', rows:[['To see', 'the Colosseum, the forum, the harbour'], ['Water', 'by aqueduct from Harrow Ridge, 24 m up'], ['Terrace', '6 m above the quays']] }, [
    { id:'Temple of Venus and Roma', kind:'Temple', box:[1054, 1081, 664, 708], z:[Z1, Z1 + 19], status:'the doors are open', rows:[['Columns', '26, six across the front'], ['Faces', 'south, to the harbour']] },
    { id:'Arch of Titus', kind:'Triumphal arch', box:[1154, 1182, 693, 702], z:[Z1, Z1 + 23], status:'over the way up from the harbour', rows:[['Height', '19 m, and the chariot on top'], ['For', 'a triumph, and everyone who walks under it']] },
    { id:'The portico', kind:'Colonnade · shops', box:[1203, 1279, 695, 712], z:[Z1, Z1 + 12], status:() => { const h = hourAt(sim.t); return h > 7 && h < 20 ? 'open' : 'shuttered'; }, rows:[['Columns', '15'], ['Shops', 'a baker, a scribe, a barber, six more']] },
    { id:'Horrea', kind:'Warehouses', box:[1047, 1135, 741, 757], z:[Z0, Z0 + 9], status:'oil on the left, grain on the right', rows:[['Filled from', 'the Fortuna, a voyage at a time'], ['Voyages in', '']] },
    { id:'Harbour market', kind:'Market', box:[1195, 1275, 743, 751], z:[Z0, Z0 + 4], status:() => { const h = hourAt(sim.t); return h > 6 && h < 19 ? 'nine stalls trading' : 'packed up for the night'; }, rows:[['Sells', 'figs, olives, fish, lamps, a second-hand helmet']] },
    { id:'The Pharos', kind:'Lighthouse', box:[1238, 1254, 830, 846], z:[Z0, Z0 + 27], status:() => night() ? 'the fire is lit' : 'the fire is laid for tonight', rows:[['Height', '27 m, in three stages'], ['Burns', 'pine and pitch']] }]);
  const horrea = isle.buildings.find((b: any) => b.id === 'Horrea'); horrea.card.rows = () => [['Filled from', 'the Fortuna, a voyage at a time'], ['Voyages in', String(corbita.trips)]];
  const aq = isleEntity(aqueduct, { id:'Aqua Harroviana', kind:'Aqueduct', box:[1250, 1258, 204, 668], z:[0, 27], status:'running', rows:[['From', 'a spring under Harrow Ridge'], ['To', 'the fountain on Isola Romana'], ['Length', '434 m on 35 piers, two tiers of arches'], ['Falls', '5.5 m on the way, about 1 in 80'], ['For ships', 'one arch 24 m wide']] }, []);

  return { ground, col, peeks:[[G, col]], entities:() => [col, isle, ...isle.buildings, aq, trireme, corbita, ...men, referee, ...romans, ...tourists], vehicles:() => [trireme, corbita],
    update(dt: number) {
      play(dt); sail(trireme, dt, 34); sail(corbita, dt, 40);
      const rowing = trireme.v > 0.2; trireme.sail = trireme.v > 3.5 && trireme.y > 860; tri.sail.visible = trireme.sail; tri.furled.visible = !trireme.sail && !FAR; for (const o of tri.oars) { o.visible = rowing && !FAR; o.position.x = Math.sin(sim.t * 2.4) * 0.9; o.position.y = Math.cos(sim.t * 2.4) * 0.3; }
    },
    detail() { lite(trireme); for (const m of others()) m.place(); }, games };
}
