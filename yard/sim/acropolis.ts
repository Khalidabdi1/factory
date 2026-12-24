import { hooks, scene } from '../shared';
import { rand } from '../kernel/math';
import { ACRO } from '../isles';
import { buildAcropolis, theatreCrowd } from '../world/acropolis';
import { hourAt, sim } from './core';
import { Person } from './person';
import { Folk, paths, type Place } from './folk';
import { isleEntity } from './places';

// ---- Temple Rock ----
// Visitors come up the ramp by day; masons work in the great temple. At seven in the evening there is a play in the
// theatre: three actors in masks on the stage, a chorus of eight that dances round the orchestra and back, a full house.
const Z = ACRO.z, [CX, CY] = ACRO.theatre, V = -Math.PI / 2;
const PLAYS = [['Antigone', 'Sophocles', 'She will bury her brother; the king has forbidden it'], ['The Frogs', 'Aristophanes', 'A god goes to Hades to fetch back a poet'], ['Medea', 'Euripides', 'It does not end well for anyone'], ['The Birds', 'Aristophanes', 'Two men found a city in the sky']];
export function buildAcropolisSys() {
  const base = buildAcropolis(), crowd = theatreCrowd(); scene.add(base, crowd); crowd.visible = false;
  const play: any = { on:false, n:0, t:0, scene:0 };
  const cast = [['The Protagonist', 'takes the lead, and three other parts'], ['The Second Actor', 'everyone who argues with him'], ['The Third Actor', 'the messenger, mostly']].map(([id, does], i) => { const a: any = new Person({ look:'actor', id, x:CX - 6 + i * 6, y:CY + 13, h:V, speed:1.1 }); a.hidden = true; a.lz = 4.2; a.info = () => ({ kind:'Actor · in a mask', title:id, status:a.status(), rows:[['Plays', does], ['Tonight', PLAYS[play.n % PLAYS.length][0]]] }); return a; });
  const chorus = Array.from({ length:8 }, (_, i) => { const c: any = new Person({ look:'roman', id:`Chorus, ${i + 1} of 8`, x:CX, y:CY, h:0, speed:1.2 }); c.hidden = true; c.update = function (dt: number) { if (this.hidden) return; const s = Math.floor(play.t / 16) % 3, w = s === 0 ? 0.35 : s === 1 ? -0.35 : 0; this.a = (this.a ?? i / 8 * Math.PI * 2) + w * dt; const r = s === 2 ? 4.2 + 1.2 * Math.sin(play.t * 1.6) : 6; this.x = CX + r * Math.cos(this.a); this.y = CY - 1 + r * 0.86 * Math.sin(this.a); this.h = w ? this.a + Math.sign(w) * Math.PI / 2 : Math.atan2(CY - 1 - this.y, CX - this.x); this.lz = 3.02; this.v = 0; Person.prototype.update.call(this, 0); this.phase += dt * (w ? 6 : 3); const q = Math.sin(this.phase) * 0.5; this.legs[0].rotation.z = q; this.legs[1].rotation.z = -q; this.arms[0].rotation.z = this.arms[1].rotation.z = s === 2 ? 2.6 : 0.8 + q * 0.4; this.label = s === 0 ? 'dancing the strophe' : s === 1 ? 'dancing the antistrophe' : 'calling on the gods'; };
    c.info = () => ({ kind:'Chorus · in the orchestra', title:c.id, status:c.status(), rows:[['Role', 'to know better, in unison']] }); return c; });
  const route = paths([[[2134, 384], [2196, 384]], [[2196, 384], [2214, 384]], [[2214, 384], [2232, 392]], [[2232, 392], [2262, 393]], [[2262, 393], [2348, 393]], [[2348, 393], [2349, 372]], [[2232, 392], [2222, 366]], [[2232, 392], [2224, 408]]]);
  const top: Place = { id:'acropolis', kind:'Temple Rock', route, gate:[2134, 384], hours:[7.5, 20], spots:[{ p:[2290, 393.5], name:'the great temple', say:'counting what columns are left', h:V, w:3 }, { p:[2330, 393.5], name:'the great temple', say:'reading the board about the restoration', h:V, w:2 }, { p:[2348, 374], name:'the east front', say:'looking up at the gable', h:Math.PI, w:2 }, { p:[2230, 365], name:'the porch', say:'with the maidens, for a photograph', h:V, w:2 }, { p:[2232, 390], name:'the goddess', say:'at the feet of the bronze', h:-0.9 }, { p:[2250, 388.2], name:'the edge', say:'looking down into the theatre', h:0.9 }, { p:[2216, 408], name:'the wall', say:'watching the castle across the water', h:Math.PI }] };
  const works: Place = { id:'masons', kind:'the restoration', route:(a, b) => [a, b], gate:[2300, 390], hours:[7, 17.5], spots:[{ p:[2303, 390.5], name:'a block', say:'chipping at a new block', h:V, t:[14, 26] }, { p:[2316, 391], name:'a block', say:'matching a joint', h:V, t:[10, 20] }, { p:[2284, 390.8], name:'the drawings', say:'checking the drawings', h:V }] };
  const folk = [...['C. Marlow', 'J. Hathaway', 'O. Prescott', 'L. Ferris', 'T. Winterbourne', 'N. Calder'].map(id => new Folk(id, 'walker', top)), ...['S. Mason', 'B. Stone'].map(id => new Folk(id, 'worker', works, { role:'Mason' }))];
  const day = () => { const h = hourAt(sim.t); return h > 7.5 && h < 20; };
  const isle = isleEntity(base, { id:'Temple Rock', kind:'Island · an acropolis', box:[2150, 2392, 312, 468], z:[0, Z], status:() => play.on ? 'floodlit, a play on below' : day() ? 'open' : 'floodlit', rows:[['Height', '27 m to the terrace'], ['Way up', 'the ramp at the west end'], ['Olives', 'sixty or so, all the goddess’s']] }, [
    { id:'The Great Temple', kind:'Temple · under restoration', box:[2271, 2343, 355, 388], z:[Z, Z + 20], status:() => { const h = hourAt(sim.t); return h > 7 && h < 17.5 ? 'the crane is lifting' : 'floodlit'; }, rows:[['After', 'the Parthenon, full size: 70 by 31 m'], ['Columns', '46, eight across the ends'], ['Lost', 'its roof and middle, to gunpowder'], ['Finished by', 'nobody will say']] },
    { id:'Porch of the Maidens', kind:'Temple', box:[2225, 2250, 345, 365], z:[Z, Z + 13], status:'six of them, still holding it up', rows:[['Beside it', 'the first olive tree']] }, { id:'The gateway', kind:'Propylaea', box:[2193, 2209, 366, 404], z:[Z, Z + 14], status:() => day() ? 'open' : 'shut', rows:[['Up to it', '34 steps, all of them long']] }, { id:'Temple of Victory', kind:'Temple', box:[2190, 2200, 402, 415], z:[Z, Z + 9], status:'small, and pleased with itself', rows:[['Size', '6 by 9 m']] }, { id:'The bronze goddess', kind:'Statue', box:[2236, 2240, 380, 384], z:[Z, Z + 12], status:'spear in hand', rows:[['Height', '9 m on her plinth'], ['Seen from', 'ships, by the glint of her helmet']] },
    { id:'The theatre', kind:'Theatre · cut in the rock', box:[CX - 42, CX + 42, CY - 41, CY + 17], z:[2, Z], status:() => play.on ? `${PLAYS[play.n % 4][0]}, ${['the prologue', 'the second scene', 'the third scene', 'the last scene'][Math.min(3, Math.floor(play.t / 14))]}` : 'a play tonight at seven', rows:() => { const p = PLAYS[play.n % 4]; return [[play.on ? 'Tonight' : 'Next', `${p[0]}, by ${p[1]}`], ['The story', p[2]], ['Seats', 'twenty rows, about 1,400'], ['Heard from', 'the back row, a dropped pin']]; } }]);
  for (const a of [...cast, ...chorus]) a.place();
  const spots = [[-9, 13], [-4, 12.4], [1, 13.4], [6, 12.4], [10, 13]];
  return { base, play, peeks:[], entities:() => [isle, ...isle.buildings, ...cast, ...chorus, ...folk],
    update(dt: number) {
      const h = hourAt(sim.t), on = h >= 19 && h < 22.5 && !hooks.raining();
      if (on && !play.on) { play.on = true; play.t = 0; cast.forEach((a, i) => { a.hidden = false; a.steps = []; a.x = CX - 6 + i * 6; a.y = CY + 13; }); for (const c of chorus) c.hidden = false; }
      if (!on && play.on) { play.on = false; play.n++; for (const a of [...cast, ...chorus]) { a.hidden = true; a.place(); } }
      crowd.visible = h >= 18.6 && h < 22.8 && !hooks.raining(); if (!play.on) return; play.t += dt;
      // whoever has the speech comes forward with an arm up; the others give ground
      const who = Math.floor(play.t / 5) % 3; cast.forEach((a, i) => { a.stance = i === who && Math.sin(sim.t * 2 + i) > -0.2 ? 'hands' : null; a.label = i === who ? 'speaking' : 'listening'; if (!a.steps.length && Math.floor(play.t / 5) !== a.cue) { a.cue = Math.floor(play.t / 5); const s = spots[(a.cue * 2 + i * 2) % 5]; a.walk([[CX + s[0], CY + s[1] - (i === who ? 1.2 : 0), 4.2]]).face(V + rand(-0.4, 0.4)); } });
    }, detail() {} };
}
