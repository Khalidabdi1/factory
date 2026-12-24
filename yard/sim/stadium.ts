import * as THREE from 'three';
import { hooks, scene } from '../shared';
import { W } from '../kernel/iso';
import { clamp, rand, rng, wrap } from '../kernel/math';
import { Part, pose } from '../kernel/part';
import { PITCH } from '../isles';
import { arrivals, boardFace, buildBall, buildFooter, buildSail, buildStadium, stadiumCut, stadiumShell, standCrowd } from '../world/stadium';
import { clock, hourAt, sim } from './core';
import { FAR, TINY } from './person';
import { Folk, paths, type Place } from './folk';
import { isleEntity } from './places';

// ---- the football ----
// One match a day, kicked off at three. A half lasts a minute of the town's time, so the second is played under the
// lights. Nothing is scripted: every player has a place in a four-four-two that slides about the pitch with the ball; the
// nearest to a loose ball goes for it, whoever has it runs at goal, passes to a man in space or shoots, and the nearest
// opponent closes him down. The goalkeepers come across their line for a shot and hold most of them.
const [CX, CY] = PITCH.c, { hw:HW, hd:HD, z:PZ } = PITCH, HALF = 60;
const CLUBS: [string, string][] = [['Newhaven Town', 'the Gulls'], ['Millbrook Rovers', 'the Shepherds'], ['Riverside Athletic', 'the Forklifts'], ['Port United', 'the Dockers'], ['Harrow Rangers', 'the Tunnellers'], ['Beacon Hill', 'the Stargazers']];
const NAMES_ = ['Ellis', 'Barnaby', 'Croft', 'Dray', 'Eastman', 'Fenn', 'Garland', 'Hollis', 'Ives', 'Jessop', 'Kirk', 'Lowe', 'Mercer', 'Nash', 'Orme', 'Pike', 'Quill', 'Rowe', 'Sharp', 'Tate', 'Underhill', 'Vance'];
// a four-four-two: along the pitch (−1 one's own goal line, 1 the other's), across it
const FORM = [[-0.97, 0], [-0.62, -0.66], [-0.68, -0.22], [-0.68, 0.22], [-0.62, 0.66], [-0.1, -0.7], [-0.2, -0.22], [-0.2, 0.22], [-0.1, 0.7], [0.34, -0.2], [0.3, 0.24]], ROLE = ['goalkeeper', 'right back', 'centre half', 'centre half', 'left back', 'right wing', 'midfield', 'midfield', 'left wing', 'striker', 'striker'];
type Pl = any;
export function buildStadiumSys() {
  const base = buildStadium(); scene.add(base); base.add(stadiumShell(false)); const shell = stadiumShell(true), cut = stadiumCut(), sails = [1, -1].map(h => { const g = buildSail(h); base.add(g); return g; }); cut.visible = false; base.add(shell, cut); let sail = 0.05; const outside = arrivals(); outside.visible = false; base.add(outside); const crowds = Array.from({ length:8 }, (_, q) => { const g = standCrowd(q); g.visible = false; scene.add(g); return g; });
  const players: Pl[] = []; for (const side of [0, 1]) FORM.forEach((f, i) => { const m = buildFooter(side ? 'n' : 'k', i === 0); m.g.visible = false; scene.add(m.g); const k: Pl = { kind:'footballer', id:NAMES_[side * 11 + i], side, i, f, m, groups:[m.g], pick:[0, 0, 1.2], x:CX, y:CY, h:0, v:0, phase:i, goals:0, km:0,
    status() { return M.phase === 'off' ? 'off the pitch' : M.has === this ? 'on the ball' : this.job ?? 'in position'; }, info() { return { kind:`${ROLE[i]} · ${M.teams[side][0]}`, title:`${i + 1 > 11 ? '' : `${i + 1}. `}${this.id}`, status:this.status(), rows:[['Goals today', String(this.goals)], ['Covered', `${(this.km / 1000 * 8).toFixed(1)} km`], ['Speed', `${Math.round(this.v * 3.6)} km/h`]] }; }, readout() { return `${this.id} · ${this.status()}`.toLowerCase(); } }; m.g.userData.entity = k; players.push(k); return k; });
  const ballG = buildBall(); ballG.visible = false; scene.add(ballG); const ball = { x:CX, y:CY, z:0, vx:0, vy:0, vz:0 };
  const M: any = { phase:'off', t:0, half:1, score:[0, 0], shots:[0, 0], poss:[1, 1], teams:[CLUBS[0], CLUBS[1]], has:null as Pl, last:null as Pl, log:[] as string[], day:0, wait:0, cheer:0, wave:-1, results:[] as string[], cool:0 };
  let board: THREE.Group | null = null, boardKey = '';
  const minute = () => Math.min(45, Math.floor(M.t / HALF * 45) + 1) + (M.half - 1) * 45, dir = (s: number) => (s === 0 ? 1 : -1) * (M.half === 1 ? 1 : -1);
  const clockText = () => M.phase === 'off' ? 'KO 15:00' : M.phase === 'break' ? 'HT' : M.phase === 'full' ? 'FT' : `${minute()}'`;
  function drawBoard() { const key = [M.teams[0][0], M.teams[1][0], ...M.score, clockText()].join('|'); if (key === boardKey) return; boardKey = key; if (board) { board.traverse((o: any) => { o.geometry?.dispose(); o.material?.map?.dispose(); }); board.removeFromParent(); } board = boardFace(M.teams[0][0], M.teams[1][0], M.score[0], M.score[1], clockText()); board.userData.entity = ground; scene.add(board); }
  const home = (p: Pl): [number, number] => { // his place now: the shape slides up and down with the ball, and squeezes toward it
    const d = dir(p.side), bx = (ball.x - CX) / HW * d, by = (ball.y - CY) / HD, att = M.last?.side === p.side ? 0.1 : -0.06; if (p.i === 0) return [CX - d * HW * (0.955 - 0.05 * Math.max(0, bx)), CY + clamp((ball.y - CY) * 0.16, -3.2, 3.2)];
    return [CX + d * HW * clamp(p.f[0] + bx * 0.42 + att, -0.93, 0.93), CY + HD * clamp(p.f[1] * (0.92 - 0.12 * Math.abs(bx)) + by * 0.26, -0.95, 0.95)]; };
  const D = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
  function kick(p: Pl, tx: number, ty: number, v: number, loft = 0) { const d = Math.hypot(tx - ball.x, ty - ball.y) || 1; ball.vx = (tx - ball.x) / d * v; ball.vy = (ty - ball.y) / d * v; ball.vz = loft; M.last = p; M.has = null; p.coolT = 0.55; }
  function centre(side: number) { ball.x = CX; ball.y = CY; ball.z = ball.vx = ball.vy = ball.vz = 0; M.has = null; M.wait = 2.6; M.ko = side; for (const p of players) p.set = true; }
  function goal(side: number) {
    M.score[side]++; const by = M.last; M.cheer = 7; const own = by && by.side !== side; if (by && !own) by.goals++; M.log.push(`${minute()}' ${by?.id ?? 'somebody'}${own ? ' (own goal)' : ''}`); M.scorer = own ? null : by; M.phase = 'goal'; M.gt = 0;
  }
  function think(p: Pl, dt: number) {
    // on the ball: at goal, unless someone is on him; then a pass, or a shot from where one might go in
    const d = dir(p.side), gx = CX + d * HW, toGoal = Math.hypot(gx - p.x, CY - p.y), opp = players.filter(o => o.side !== p.side), press = Math.min(...opp.map(o => D(o, p)));
    if ((M.cool -= dt) > 0) return; M.cool = rand(0.35, 0.8);
    if (p.i && toGoal < 27 && rng() < (toGoal < 13 ? 0.85 : 0.34)) { const wide = rng() < 0.3 ? rand(3.8, 7) * (rng() < 0.5 ? -1 : 1) : rand(-3.3, 3.3); M.shots[p.side]++; p.job = 'shooting'; kick(p, gx + d, CY + wide, rand(21, 28), rand(0, toGoal > 16 ? 4.6 : 2)); M.shot = { side:p.side, y:CY + wide }; return; }
    if (press < 2.3 || p.i === 0 || rng() < 0.2) {
      let best: Pl = null, bs = -Infinity; for (const q of players) { if (q.side !== p.side || q === p || q.i === 0) continue; const L = D(p, q); if (L < 6 || L > 38) continue; const open = Math.min(...opp.map(o => D(o, q))), lane = Math.min(...opp.map(o => { const t = clamp(((o.x - p.x) * (q.x - p.x) + (o.y - p.y) * (q.y - p.y)) / (L * L), 0, 1); return Math.hypot(p.x + (q.x - p.x) * t - o.x, p.y + (q.y - p.y) * t - o.y); })), s = (q.x - p.x) * d * 0.09 + Math.min(open, 9) * 0.35 + Math.min(lane, 5) * 0.6 - L * 0.03 + rng() * 1.2; if (s > bs) { bs = s; best = q; } }
      if (best) { const L = D(p, best), v = clamp(9 + L * 0.42, 11, 23), lead = L / v * 0.8; p.job = 'passing'; best.job = 'running on to it'; kick(p, best.x + Math.cos(best.h) * best.v * lead + d * 1.5, best.y + Math.sin(best.h) * best.v * lead, v, L > 24 ? 5.4 : 0); return; } }
  }
  function run(p: Pl, tx: number, ty: number, vmax: number, dt: number) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), want = d < 0.3 ? 0 : Math.min(vmax, d * 1.5 + 0.4); p.v += clamp(want - p.v, -11 * dt, 6.5 * dt); if (d > 0.3) { const e = wrap(Math.atan2(dy, dx) - p.h); p.h += clamp(e, -8 * dt, 8 * dt); const k = Math.min(d, p.v * dt); p.x += dx / d * k; p.y += dy / d * k; p.km += k; } else p.h += clamp(wrap(Math.atan2(ball.y - p.y, ball.x - p.x) - p.h), -5 * dt, 5 * dt); p.phase += dt * (2 + p.v * 1.7);
  }
  function playOn(dt: number) {
    M.t += dt; const b = ball; for (const p of players) p.coolT = Math.max(0, (p.coolT ?? 0) - dt);
    if (M.has) { const p = M.has; M.poss[p.side] += dt; think(p, dt); if (M.has) { b.x += (p.x + Math.cos(p.h) * 0.7 - b.x) * Math.min(1, dt * 14); b.y += (p.y + Math.sin(p.h) * 0.7 - b.y) * Math.min(1, dt * 14); b.z = 0; } }
    else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 9.8 * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -2 ? -b.vz * 0.5 : 0; } const f = Math.exp(-dt * (b.z > 0.1 ? 0.15 : 0.62)); b.vx *= f; b.vy *= f;
      // over a line: a goal, a corner's worth of trouble, or a throw to the other side
      const ex = Math.abs(b.x - CX) > HW + 0.2, ey = Math.abs(b.y - CY) > HD + 0.2; if (ex && Math.abs(b.y - CY) < 3.6 && b.z < 2.4) { const s = Math.sign(b.x - CX); goal(dir(0) === s ? 0 : 1); return; }
      if (ex || ey) { const to = M.last ? 1 - M.last.side : 0; M.shot = null; b.x = clamp(b.x, CX - HW + (ex ? 5.5 : 0), CX + HW - (ex ? 5.5 : 0)); b.y = clamp(b.y, CY - HD + 0.4, CY + HD - 0.4); b.vx = b.vy = b.vz = b.z = 0; const near = players.filter(p => p.side === to && (ex ? p.i === 0 || Math.sign(b.x - CX) === dir(to) : p.i)).sort((p, q) => D(p, b) - D(q, b))[0]; if (near) { M.fetch = near; near.job = ex ? 'taking the goal kick' : 'taking the throw'; } } }
    // who goes for it: the nearest of each side; the rest keep their places
    const near = [0, 1].map(s => players.filter(p => p.side === s && (p.i || Math.hypot(b.x - p.x, b.y - p.y) < 9)).sort((p, q) => D(p, b) - D(q, b))[0]);
    for (const p of players) { const [hx, hy] = home(p), d = dir(p.side); let tx = hx, ty = hy, v = 5.2;
      if (M.has === p) { const gx = CX + d * HW; tx = p.i === 0 ? p.x + d * 6 : gx; ty = p.i === 0 ? p.y : CY + (p.y - CY) * (Math.abs(gx - p.x) > 26 ? 0.92 : 0.2); const o = players.filter(q => q.side !== p.side).sort((q, r) => D(q, p) - D(r, p))[0]; if (D(o, p) < 5) ty += Math.sign(p.y - o.y || 1) * 7; v = 6.1; p.job = null; }
      else if (M.fetch ? M.fetch === p : near[p.side] === p) { const L = D(p, b), t = M.has ? 0.25 : clamp(L / 9, 0, 1.1); tx = b.x + (M.has ? Math.cos(M.has.h) * M.has.v : b.vx) * t; ty = b.y + (M.has ? Math.sin(M.has.h) * M.has.v : b.vy) * t; v = 7.4; p.job = M.has ? 'closing him down' : 'after the ball'; }
      else if (p.i === 0 && M.shot && M.shot.side !== p.side) { tx = hx; ty = clamp(M.shot.y, CY - 3.4, CY + 3.4); v = 7.6; p.job = 'going across for it'; } else { p.job = null; if (Math.hypot(tx - p.x, ty - p.y) < 2.5) v = 2.4; }
      run(p, clamp(tx, CX - HW - 1, CX + HW + 1), clamp(ty, CY - HD - 1, CY + HD + 1), v, dt); }
    // a touch: whoever reaches a loose ball has it; a tackle comes off now and then
    for (const p of players) { const L = Math.hypot(p.x - b.x, p.y - b.y); if (p.coolT > 0) continue;
      if (!M.has) { const keeper = p.i === 0, reach = keeper && M.shot ? 1.9 : 1.05, fast = Math.hypot(b.vx, b.vy); if (L < reach && b.z < (keeper ? 2.5 : 1.3) && (!M.fetch || M.fetch === p)) { if (fast > 17 && !keeper && rng() > 0.1) continue; if (keeper && M.shot && M.shot.side !== p.side && rng() > 0.74) { p.coolT = 1; M.shot = null; continue; } if (keeper && M.shot && M.shot.side !== p.side) M.cheer = Math.max(M.cheer, 1.6); M.has = p; M.last = p; M.shot = null; M.fetch = null; M.cool = keeper ? 1.4 : rand(0.6, 1.5); } }
      else if (M.has.side !== p.side && L < 1.15 && rng() < dt * 2.1) { M.has.coolT = 0.9; M.has = p; M.last = p; M.cool = 0.4; } }
    if (M.t >= HALF && !(M.shot)) { if (M.half === 1) { M.phase = 'break'; M.t = 0; } else { M.phase = 'full'; M.t = 0; M.cheer = 6; const [a, c] = M.score; M.results.unshift(`${M.teams[0][0]} ${a}–${c} ${M.teams[1][0]}`); M.results.length = Math.min(3, M.results.length); } }
  }
  const lineUp = (dt: number, spread = false) => { let ok = true; for (const p of players) { const d = dir(p.side), tx = CX + d * HW * Math.min(p.f[0] - (spread ? 0 : 0.06), M.ko === p.side && p.i > 8 ? -0.01 : -0.06) + (M.ko === p.side && p.i === 9 ? d * 0.4 : 0), ty = CY + HD * p.f[1] * (M.ko === p.side && p.i > 8 ? 0.12 : 1); run(p, tx, ty, 5, dt); if (Math.hypot(tx - p.x, ty - p.y) > 1.6) ok = false; } return ok; };
  const tunnel = (dt: number) => { let gone = true; for (const p of players) { const ty = CY - HD - 4; run(p, CX + (p.i - 5) * 0.6, ty, 3.4, dt); if (Math.hypot(p.x - CX - (p.i - 5) * 0.6, p.y - ty) > 1.2) gone = false; } return gone; };

  const ground: any = isleEntity(base, { id:'Harbour Point', kind:'Football ground · Newhaven', box:[1036, 1232, 294, 434], z:[0, 54], status:() => M.phase === 'off' ? 'next match at three' : `${M.teams[0][0]} ${M.score[0]}–${M.score[1]} ${M.teams[1][0]} · ${clockText().toLowerCase()}`, rows:() => { const [a, b] = M.poss, s = a + b; return [['Playing', `${M.teams[0][0]}, ${M.teams[0][1]}`], ['Against', `${M.teams[1][0]}, ${M.teams[1][1]}`], ...(M.phase !== 'off' ? [['Goals', M.log.slice(-4).join(' · ') || 'none yet'], ['Shots', `${M.shots[0]} – ${M.shots[1]}`], ['Possession', `${Math.round(a / s * 100)}% – ${Math.round(b / s * 100)}%`], ['Crowd', '31,240']] : []), ...(M.results[0] ? [['Last result', M.results[0]]] : []), ['Roof', sail > 0.98 ? 'closed' : sail > 0.06 ? 'the sail is running out' : 'open to the sky'], ['It is', clock(sim.t)]] as [string, string][]; }, actions:() => M.phase === 'off' ? [['Kick off now', () => start()]] : M.has ? [['Follow the ball', () => hooks.track(M.has ?? players[9])]] : [] }, []);
  ground.kind = 'stadium'; base.userData.peek = { shell, cut, near:true, hides:() => false, box:[CX - 60, CX + 60, CY - 44, CY + 44], z:[0, 24] };
  function start() { M.day++; const h = M.day % CLUBS.length, a = (M.day * 2 + 1) % CLUBS.length; M.teams = [CLUBS[h], CLUBS[a === h ? (a + 1) % CLUBS.length : a]]; Object.assign(M, { phase:'out', t:0, half:1, score:[0, 0], shots:[0, 0], poss:[1, 1], log:[], has:null, last:null, shot:null, fetch:null, ko:0 }); ball.x = CX; ball.y = CY; ball.z = 0; for (const p of players) { p.goals = 0; p.km = 0; p.x = CX + (p.i - 5) * 0.6; p.y = CY - HD - 4 - p.side; } }
  // ---- people outside ----
  const route = paths([[[1060, 277], [1134, 277]], [[1134, 277], [1210, 277]], [[1134, 277], [1134, 291]], [[1072, 291], [1134, 291]], [[1134, 291], [1194, 291]]]), up = Math.PI / 2, fans: Place = { id:'fans', kind:'Harbour Point', route, gate:[1134, 296.5], hours:[8, 23.5], spots:[{ p:[1074, 290.6], name:'the club shop', say:'choosing a scarf', h:-up, w:2 }, { p:[1192, 290.6], name:'the ticket office', say:'in the queue for tickets', h:-up, w:2 }, { p:[1134, 289.4], name:'the statue', say:'meeting a friend by the statue', h:-up }, { p:[1100, 292], name:'the turnstiles', say:'waiting for the gates', h:up }, { p:[1160, 292], name:'the turnstiles', say:'comparing line-ups', h:up }, { p:[1090, 277.4], name:'the promenade', say:'eating chips on the promenade', h:up }] };
  const folk = ['K. Barrow', 'D. Teller', 'M. Finch', 'A. Goddard', 'S. Lyle'].map((id, i) => new Folk(id, i % 2 ? 'walker' : 'newhaven', fans, { role:'Supporter' }));

  let lastH = hourAt(sim.t);
  const place = () => { const show = !FAR && M.phase !== 'off' && !M.inside; for (const p of players) { p.m.g.visible = show; if (!show) continue; pose(p.m.g, p.x, p.y, p.h, PZ + (p.jump ?? 0)); const s = Math.min(0.85, p.v * 0.14) * Math.sin(p.phase * 1.7); p.m.legs[0].rotation.z = s; p.m.legs[1].rotation.z = -s; for (const l of p.m.legs) l.visible = !TINY; } ballG.visible = show; if (show) { pose(ballG, ball.x, ball.y, 0, PZ + 0.2 + ball.z); ballG.rotation.z = -(ball.x + ball.y) * 2; } };
  return { base, M, start, peeks:[[base, ground]], entities:() => [ground, ...players, ...folk], vehicles:() => [],
    update(dt: number) {
      const h = hourAt(sim.t); if (M.phase === 'off' && lastH < 15 && h >= 15 && h < 16) start(); lastH = h;
      switch (M.phase) {
        case 'out': M.inside = false; if (lineUp(dt) && (M.t += dt) > 1.5) { M.phase = 'on'; M.t = 0; M.has = players[(M.ko ? 11 : 0) + 9]; M.cool = 0.8; M.cheer = 2; } break;
        case 'on': playOn(dt); break;
        case 'goal': M.gt += dt; ball.x += ball.vx * dt * 0.3; ball.vx *= 0.9; ball.vy *= 0.9; ball.y += ball.vy * dt * 0.3; ball.z = Math.max(0, ball.z - dt * 3); // the scorer away to the corner, arms out, the rest after him
          for (const p of players) { const s = M.scorer; p.jump = 0; if (s && p.side === s.side && p.i) { const cx = CX + dir(s.side) * (HW - 5), cy = CY + (s.y > CY ? 1 : -1) * (HD - 5); run(p, cx + (p === s ? 0 : Math.cos(p.i) * 1.8), cy + (p === s ? 0 : Math.sin(p.i) * 1.8), p === s ? 7.4 : 6.4, dt); if (p.v < 1 && M.gt > 2) p.jump = Math.abs(Math.sin(sim.t * 8 + p.i)) * 0.45; p.job = p === s ? 'has scored!' : 'celebrating'; } else { run(p, ...home(p), 2.2, dt); } }
          if (M.gt > 6.5) { for (const p of players) p.jump = 0; const s = M.scorer?.side ?? (M.last ? M.last.side : 0); centre(1 - s); M.phase = 'reset'; } break;
        case 'reset': if (lineUp(dt) && (M.wait -= dt) <= 0) { M.phase = 'on'; M.has = players[(M.ko ? 11 : 0) + 9]; M.last = M.has; M.cool = 0.6; } break;
        case 'break': M.t += dt; if (tunnel(dt)) M.inside = true; if (M.t > 15) { M.half = 2; M.phase = 'out'; M.t = 0; M.ko = 1; M.has = null; M.shot = null; ball.x = CX; ball.y = CY; ball.z = 0; } break;
        case 'full': M.t += dt; if (tunnel(dt)) M.inside = true; if (M.t > 22) { M.phase = 'off'; M.inside = false; } break;
      }
      // the crowd: in from an hour before; a goal has them up, and now and then a wave goes round
      const seated = M.phase !== 'off' && !(M.phase === 'full' && M.t > 14) || h >= 13.8 && h < 15; M.cheer = Math.max(0, M.cheer - dt); if (M.phase === 'on' && M.wave < 0 && rng() < dt / 50) M.wave = 0; if (M.wave >= 0 && (M.wave += dt * 2.6) > 18) M.wave = -1;
      outside.visible = !FAR && (h >= 12.9 && h < 15 && M.phase === 'off' || M.phase === 'full' && M.t > 9 || M.phase === 'out' && M.half === 1);
      crowds.forEach((g, q) => { g.visible = seated; const w = M.wave >= 0 ? Math.max(0, 1 - Math.abs(M.wave % 8 - q)) * 0.9 : 0; g.position.y = Math.max(w, M.cheer > 0 ? Math.abs(Math.sin(sim.t * 7.5 + q * 0.8)) * 0.5 * Math.min(1, M.cheer) : 0); });
      // the sail: out over the pitch in the rain and through the heat of the day, in for a match
      const shut = hooks.raining() || M.phase === 'off' && h > 10.5 && h < 13.6; sail += clamp((shut ? 1 : 0.05) - sail, -dt / 9, dt / 9); for (const g of sails) g.scale.z = sail;
      place(); drawBoard();
    }, detail() { place(); } };
}
