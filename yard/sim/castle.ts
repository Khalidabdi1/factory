import * as THREE from 'three';
import { hooks, scene } from '../shared';
import { W } from '../kernel/iso';
import { clamp, ease, rand } from '../kernel/math';
import { pose } from '../kernel/part';
import { SEA_Z } from '../layout';
import { CASTLE } from '../isles';
import { TREB, WALK, buildBanner, buildCastle, buildDrawbridge, buildPortcullis, buildTrebuchet } from '../world/castle';
import { clock, hourAt, sim } from './core';
import { FAR, Person } from './person';
import { Folk, paths, type Place } from './folk';
import { isleEntity } from './places';

// ---- the castle ----
// The drawbridge comes down at half past six and goes up at nine, the portcullis behind it. Between times visitors come
// and go, the guard walks the walls, and every two hours from eleven the trebuchet is wound down, loaded, and let go out
// to sea: the arm goes over, the stone goes off its sling and drops into the water 100 m out.
const Z = CASTLE.z, [WX0, WX1, WY0, WY1] = CASTLE.ward, GY = CASTLE.gateY, TX = 1968.5, TY = 412.5;
export function buildCastleSys() {
  const base = buildCastle(); scene.add(base);
  const bridge = buildDrawbridge(), grate = buildPortcullis(), chains = new THREE.Group(); pose(bridge, CASTLE.bridge[0], GY, 0, Z - 0.3); pose(grate, WX1 + 3, GY, 0, Z); scene.add(bridge, grate, chains);
  const flag = buildBanner(7.5, 4.2), pole = [2014, 346, Z + 35]; for (const f of flag) scene.add(f);
  const T = buildTrebuchet(); pose(T.g, TX, TY, -Math.PI / 2, Z); scene.add(T.g, T.stone, T.splash);
  const st = { down:1, want:1, shots:0, phase:'idle', t:0, last:-1, len:0 };
  const treb: any = { kind:'trebuchet', id:'The trebuchet', groups:[T.g], pick:[0, 0, 8], status() { return { idle:'wound down', wind:'the crew are winding it down', load:'a stone in the sling', loose:'let go!', fly:'the stone is away', splash:'in the sea' }[st.phase] ?? ''; },
    info() { return { kind:'Siege engine · counterweight', title:this.id, status:this.status(), rows:[['Counterweight', '6 tonnes of lead'], ['Throws', 'an 80 kg stone, 100 m'], ['Shots today', String(st.shots)], ['Aimed at', 'nobody: the open sea'], ['Fires', 'at 11, 1, 3 and 5']], actions:st.phase === 'idle' ? [['Fire now', () => { st.phase = 'wind'; st.t = 0; }]] : [] }; }, readout() { return `trebuchet · ${this.status()}`; } };
  T.g.userData.entity = treb;
  const gate: any = { kind:'drawbridge', id:'Drawbridge', groups:[bridge], pick:[9, 0, 1], status:() => st.down > 0.99 ? 'down' : st.down < 0.01 ? 'up for the night' : st.want ? 'coming down' : 'going up',
    info() { return { kind:'Castle gate · drawbridge and portcullis', title:this.id, status:this.status(), rows:[['Span', '20 m, from the causeway'], ['Down', 'half past six to nine at night'], ['Portcullis', st.down > 0.5 ? 'raised' : 'dropped'], ['It is now', clock(sim.t)]], actions:[[st.want ? 'Raise it' : 'Lower it', () => { st.want = st.want ? 0 : 1; this.hand = sim.t + 60; }]] }; }, readout() { return `drawbridge · ${this.status()}`; } };
  bridge.userData.entity = gate;

  // the guard on the walls: round and round, at the height of the wall-walk, stopping to look out to sea
  const q = 1.4, round = [[WX0 + q, WY0 + q], [WX1 - q, WY0 + q], [WX1 - q, WY1 - q], [WX0 + q, WY1 - q]], watch = ['Sergeant Oakes', 'Harry Thorne', 'Will Marsh'].map((id, i) => { const [x, y] = round[i]; const g: any = new Person({ look:'warder', id, x, y, speed:1.25, h:0 }); g.lz = WALK; g.k = i; g.rounds = 0;
    g.think = () => { g.k = (g.k + 1) % 4; if (g.k === 0) g.rounds++; const to = round[g.k], from = round[(g.k + 3) % 4], m = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], out = Math.atan2(m[1] - (WY0 + WY1) / 2, m[0] - (WX0 + WX1) / 2); g.walk([[...m, WALK]], 'walking the wall').face(out).wait(rand(4, 9), 'watching the sea').walk([[...to, WALK]], 'walking the wall'); };
    g.info = () => ({ kind:'Warder · on the walls', title:id, status:g.status(), rows:[['Rounds', String(g.rounds)], ['Armed with', 'a halberd and a flask of tea'], ['Reports', 'gulls']] }); return g; });
  const crew = ['Gilbert', 'Osric'].map((id, i) => { const c: any = new Person({ look:'squire', id:`${id}, engineer`, x:TX + 3.4 - i * 6.8, y:TY - 3, h:Math.PI / 2, speed:1.3 }); c.label = 'minding the engine'; c.info = () => ({ kind:'Engineer · the trebuchet', title:c.id, status:c.status(), rows:[['Task', i ? 'the windlass' : 'the trigger']] }); return c; });
  // visitors: over the causeway and the bridge (when it is down), round the ward
  const V = -Math.PI / 2, gateIn = [2052, GY], route = paths([[[2091, 278], [2091, GY]], [[2091, GY], gateIn], [gateIn, [2028, GY]], [[2028, GY], [2028, 378]], [[2028, 378], [2010, 376]], [[2028, 378], [2049, 386]], [[2028, GY], [2002, 378]], [[2002, 378], [1986, 366]], [[2028, 378], [2030, 401]]].map(s => s as number[][]));
  const ward: Place = { id:'castle', kind:'the castle', route, gate:[2091, 278], hours:[8, 20], shut:() => st.down < 0.95, spots:[{ p:[2002, 377], name:'the keep', say:'looking up at the keep', h:V, w:2 }, { p:[2049, 387], name:'the butts', say:'trying a longbow', h:Math.PI / 2, t:[10, 18], w:2 }, { p:[2024, 377.6], name:'the well', say:'dropping a coin in the well', h:V }, { p:[1988, 364], name:'the smithy', say:'watching the smith', h:-2.6 }, { p:[2010, 379], name:'the great hall', say:'smelling dinner in the great hall', h:Math.PI / 2 }, { p:[2031, 401], name:'the stables', say:'feeding a horse an apple', h:V }, { p:[2094, 352], name:'the causeway', say:'taking a picture of the walls', h:Math.PI, w:2 }] };
  const folk = ['R. Penhallow', 'S. Whitcombe', 'L. Ashford', 'D. Winslow', 'M. Garrick', 'E. Thornbury'].map(id => new Folk(id, 'walker', ward));

  // ---- the shot ----
  const rest = -2.35, OFF = -0.62;   // the arm's angle wound down (its long end low, at the back), and where the stone leaves it
  const tip = (a: number) => W(TX, TY + Math.sin(a) * TREB.long, Z + TREB.axle + Math.cos(a) * TREB.long);
  let arm = 0.35; const V0 = { y:18, z:24 }, p0 = new THREE.Vector3();
  function shoot(dt: number) {
    st.t += dt;
    switch (st.phase) {
      case 'idle': arm += (0.35 * Math.cos(sim.t * 0.8) * Math.exp(-st.t * 0.25) - arm) * Math.min(1, dt * 3); break;
      case 'wind': arm = arm + clamp(rest - arm, -0.42 * dt, 0.42 * dt); for (const c of crew) c.label = 'heaving on the windlass'; if (Math.abs(arm - rest) < 0.01) { st.phase = 'load'; st.t = 0; } break;
      case 'load': for (const c of crew) c.label = 'standing clear'; if (st.t > 4) { st.phase = 'loose'; st.t = 0; } break;
      case 'loose': arm = rest + (0.9 - rest) * ease(Math.min(1, st.t / 0.95)) ** 1.25; if (arm > OFF && !st.len) { st.len = 1; p0.copy(tip(arm)); st.last = st.t; st.shots++; } if (st.t > 1.0) { st.phase = 'fly'; } break;
      case 'fly': arm = 0.9 - 0.55 * Math.min(1, (st.t - 1) / 2); break;
      case 'splash': if (st.t > 1.6) { st.phase = 'idle'; st.t = 0; st.len = 0; T.splash.visible = false; for (const c of crew) c.label = 'minding the engine'; } break;
    }
    T.arm.rotation.set(0, 0, arm);
    const flying = st.len === 1 && (st.phase === 'loose' || st.phase === 'fly'); T.stone.visible = !FAR && st.phase !== 'splash' && st.phase !== 'idle';
    if (flying) { const u = st.t - st.last; T.stone.position.set(p0.x, p0.y + V0.z * u - 4.9 * u * u, p0.z + V0.y * u); if (T.stone.position.y < SEA_Z) { T.splash.position.set(T.stone.position.x, SEA_Z, T.stone.position.z); T.splash.visible = true; st.phase = 'splash'; st.t = 0; } } else if (T.stone.visible) T.stone.position.copy(tip(arm));
    if (st.phase === 'splash') T.splash.scale.setScalar(0.4 + 1.6 * Math.sin(Math.min(1, st.t / 1.6) * Math.PI));
  }
  let lastH = -1;
  const isle = isleEntity(base, { id:'Castle Rock', kind:'Castle · in the sea', box:[1960, 2098, 279, 424], z:[0, 35], status:() => st.down > 0.5 ? 'open' : 'shut for the night', rows:[['Walls', '9 m high, 304 m round, nine towers'], ['Garrison', 'three warders, two engineers'], ['Besieged', 'never yet']] }, [
    { id:'The keep', kind:'Castle · the keep', box:[1987, 2017, 343, 371], z:[Z, Z + 32], status:'the standard is flying', rows:[['Height', '30 m to the turrets'], ['Walls', '3 m thick at the foot']] }, { id:'The gatehouse', kind:'Castle · the gate', box:[2052, 2070, 357, 383], z:[Z, Z + 26], status:() => gate.status(), rows:[['Towers', 'two, 18 m'], ['Between them', 'a portcullis, and holes to drop things through']] },
    { id:'The great hall', kind:'Castle · the ward', box:[1979, 2009, 379, 392], z:[Z, Z + 13], status:() => { const h = hourAt(sim.t); return h > 12 && h < 14 || h > 18 && h < 21 ? 'dinner is served' : 'laid for dinner'; }, rows:[['Seats', 'eighty, below the salt and above it']] }, { id:'The chapel', kind:'Castle · the ward', box:[2031, 2042, 343, 363], z:[Z, Z + 15], status:'open', rows:[['Bell', 'rung on the hour']] },
    { id:'The smithy', kind:'Castle · the ward', box:[1978, 1987, 343, 359], z:[Z, Z + 9], status:() => { const h = hourAt(sim.t); return h > 7 && h < 18 ? 'the forge is lit' : 'banked for the night'; }, rows:[['Making', 'horseshoes, and one very long sword']] }, { id:'The stables', kind:'Castle · the ward', box:[2023, 2040, 389, 399], z:[Z, Z + 7], status:'four horses in', rows:[['Also home to', 'the knights’ chargers, on tourney days']] }]);
  return { base, st, entities:() => [isle, ...isle.buildings, gate, treb, ...watch, ...crew, ...folk], peeks:[],
    update(dt: number) {
      const h = hourAt(sim.t); if (!(gate.hand > sim.t)) st.want = h >= 6.5 && h < 21 ? 1 : 0; st.down += clamp(st.want - st.down, -dt / 9, dt / 9);
      bridge.rotation.z = (1 - ease(st.down)) * 1.42; grate.position.y = Z + 5.4 * ease(clamp(st.down * 1.6 - 0.6, 0, 1)); grate.visible = !FAR;
      const wh = Math.floor(h); if (wh !== lastH) { if ([11, 13, 15, 17].includes(wh) && st.phase === 'idle' && lastH >= 0) { st.phase = 'wind'; st.t = 0; } if (wh === 0) st.shots = 0; lastH = wh; }
      shoot(dt);
      // the standard on the keep, blowing the way the wind goes: four panels, each a little behind the last
      const w = hooks.weather?.wind?.() ?? { dir:1.2, speed:6 }, a0 = w.dir + Math.PI, s = 7.5 / 4; let x = pole[0], y = pole[1]; flag.forEach((f, i) => { const a = a0 + 0.35 * Math.sin(sim.t * (3 + w.speed * 0.25) - i * 1.1) * (0.4 + i * 0.25); pose(f, x, y, a, pole[2] - i * 0.08 * Math.max(0, 6 - w.speed)); x += Math.cos(a) * s; y += Math.sin(a) * s; f.visible = !FAR; });
    }, detail() {} };
}
