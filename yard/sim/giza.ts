import * as THREE from 'three';
import { hooks, scene, sky } from '../shared';
import { W } from '../kernel/iso';
import { Path } from '../kernel/path';
import { Part, pose } from '../kernel/part';
import { LINE } from '../theme';
import { DESERT, GIZA } from '../isles';
import { buildCamel, buildGizaGround, greatPyramid, greatPyramidCut, showBands } from '../world/giza';
import { hourAt, kmh, sim } from './core';
import { FAR } from './person';
import { Folk, paths, type Place } from './folk';
import { isleEntity } from './places';

// ---- the Desert Isle ----
// A caravan of camels goes round the pyramids all day at a camel's pace; visitors walk between them, the diggers keep to
// their squares; and from eight to eleven at night there is the show: light climbs the pyramids course by course, and
// beams sweep over from beside the Sphinx.
const Z = GIZA.z;
export function buildGizaSys() {
  const ground = buildGizaGround(); scene.add(ground);
  // the Great Pyramid opens
  const G = new THREE.Group(), shell = greatPyramid(), P0 = GIZA.pyramids[0], [px, py] = P0.c; G.name = 'greatPyramid'; G.add(shell); scene.add(G);
  const great: any = { kind:'pyramid', id:P0.id, groups:[G], pick:[px, py + P0.b, Z + 12], status() { return showing() ? 'lit for the show' : 'open to visitors'; },
    info() { return { kind:'Pyramid · Khufu’s, at six tenths', title:this.id, status:this.status(), rows:[['Here', '140 m a side, 89 m high'], ['At Giza', '230 m a side, 139 m high now'], ['Blocks there', 'about 2.3 million'], ['Inside', 'three chambers, one gallery'], ['Next show', showing() ? 'on now' : 'at eight tonight']], actions:[['Look inside', () => hooks.lookInside(this)]] }; },
    readout() { return `great pyramid · ${this.status()}`; } };
  G.userData.entity = great; G.userData.peek = { shell, box:[px - P0.b, px + P0.b, py - P0.b, py + P0.b], z:[Z, Z + 86], hides:() => false, section:() => ({ cut:greatPyramidCut(), inside:new THREE.Group(), spots:null }) };
  const bands = showBands(); bands.flat().forEach(b => scene.add(b));
  const showing = () => { const h = hourAt(sim.t); return h >= 20 && h < 23 && !hooks.raining(); };
  // the beams, three pairs of hairlines swung about a lamp each, drawn with the sky so nothing cuts them off
  const beams = [0, 1, 2].map(() => { const p = new Part(); for (const d of [-0.02, 0, 0.02]) p.seg('live', W(0, 0, 0), W(260, 260 * d, 0)); const g = p.build('beam'); g.traverse((o: any) => { if (o.isLineSegments2) o.material = (LINE as any).live; }); g.visible = false; g.rotation.order = 'YZX'; sky.add(g); return g; });

  // ---- the caravan ----
  const road = new Path([[1690, 646], [1716, 660], [1716, 676], [1600, 676], [1580, 716], [1512, 730], [1464, 760], [1400, 772], [1376, 740], [1376, 660], [1420, 640], [1440, 560], [1482, 552], [1566, 552], [1572, 486], [1660, 488], [1756, 510], [1756, 620], [1690, 646]], 16, true);
  const camels = Array.from({ length:7 }, (_, i) => { const m = buildCamel(i !== 3 && i !== 5, i % 3 === 1); scene.add(m.g); return m; });
  const caravan: any = { kind:'caravan', id:'The caravan', groups:camels.map(c => c.g), pick:[0, 0, 2], s:0, laps:0, v:1.5, resting:false, status() { return this.resting ? 'couched for the night by the camp' : 'on the way round the pyramids'; },
    info() { return { kind:'Seven camels', title:this.id, status:this.status(), rows:[['Lead', 'Bess, who will not be overtaken'], ['Riding', 'five, and two carrying the tents'], ['Speed', kmh(this.resting ? 0 : this.v)], ['Rounds', String(this.laps)]] }; }, readout() { return `the caravan · ${this.status()}`; }, route() { return { path:road, s:this.s, closed:true, next:null }; } };
  for (const c of camels) c.g.userData.entity = caravan;
  const place = () => camels.forEach((c, i) => { const a = road.at(caravan.s - i * 4.6), t = sim.t * 3.2 + i * 1.7, on = !caravan.resting; pose(c.g, a.x, a.y, a.h, DESERT.z(a.x, a.y) - (on ? 0 : 0.95) + (on ? 0.05 * Math.sin(t * 2) : 0)); c.legs[0].rotation.z = on ? 0.4 * Math.sin(t) : 1.5; c.legs[1].rotation.z = on ? -0.4 * Math.sin(t) : 1.5; c.g.visible = !FAR; });

  // ---- people ----
  const V = -Math.PI / 2, route = paths([[[1700, 800], [1700, 728]], [[1700, 728], [1700, 682]], [[1700, 682], [1600, 682]], [[1600, 682], [1600, 650]], [[1700, 728], [1704, 728]], [[1600, 682], [1510, 706]], [[1510, 706], [1490, 744]], [[1510, 706], [1462, 716]], [[1462, 716], [1430, 744]], [[1462, 716], [1404, 662]], [[1700, 682], [1700, 644]]]);
  const place_: Place = { id:'giza', kind:'Desert Isle', route, gate:[1700, 800], hours:[7, 23], spots:[{ p:[1699, 700], name:'the Sphinx', say:'face to face with the Sphinx', h:Math.PI, t:[8, 18], w:3 }, { p:[1698, 646], name:'the Great Pyramid', say:'counting the courses', h:-2.4, w:2 }, { p:[1600, 660], name:'the temple', say:'at the head of the causeway', h:V }, { p:[1512, 706], name:'the Second Pyramid', say:'looking up at the casing', h:V, w:2 },
    { p:[1492, 747], name:'the camp', say:'drinking tea at the camp', h:0, sit:'ground', t:[14, 26], w:2 }, { p:[1432, 742], name:'the Third Pyramid', say:'resting in its shade', h:V }, { p:[1701, 726], name:'the seats', say:'keeping a seat for the show', h:Math.PI, w:() => showing() ? 9 : 0.4, t:[16, 30] }] };
  const dig: Place = { id:'dig', kind:'The dig', route:(a, b) => [a, b], gate:[1420, 648], hours:[6, 18], spots:[{ p:[1396, 644], name:'square A1', say:'brushing at a wall', h:0, sit:'ground', t:[12, 24] }, { p:[1408, 650], name:'square C2', say:'sieving the spoil', h:0, t:[8, 16] }, { p:[1420, 646], name:'the table', say:'drawing a potsherd', h:0, t:[10, 20] }, { p:[1402, 656], name:'square B3', say:'measuring a course', h:V }] };
  const folk = [...['I. Fenwick', 'O. Drummond', 'K. Sorensen', 'J. Palmer', 'A. Beaumont', 'V. Holt', 'W. Ashby'].map(id => new Folk(id, 'walker', place_)), ...['Dr. M. Ellery', 'T. Radcliffe', 'G. Pym'].map(id => new Folk(id, 'worker', dig, { role:'Archaeologist' }))];

  const pyr = (i: number, rows: [string, string][]) => { const { id, c:[x, y], b, h } = GIZA.pyramids[i]; return { id, kind:'Pyramid', box:[x - b, x + b, y - b, y + b], z:[Z, Z + h] as [number, number], status:() => showing() ? 'lit for the show' : 'closed to climbers', rows }; };
  const isle = isleEntity(ground, { id:'Desert Isle', kind:'Island · sand and stone', box:[1350, 1770, 476, 796], status:() => showing() ? 'the light show is on' : 'dry, with a breeze', rows:[['To see', 'three pyramids, the Sphinx, a dig'], ['Show', 'light on the pyramids, eight to eleven'], ['Land', 'at the jetty on the south shore']] }, [
    pyr(1, [['Here', '128 m a side, 87 m high'], ['After', 'Khafre’s'], ['Its cap', 'the last of the smooth casing']]), pyr(2, [['Here', '64 m a side, 40 m high'], ['After', 'Menkaure’s'], ['At its foot', 'four courses in granite']]),
    { id:'The Sphinx', kind:'Statue · cut from the quarry', box:[1636, 1694, 686, 714], z:[1.6, 19], status:() => showing() ? 'telling the story of the show' : 'looking east', rows:[['Long', '47 m, paws and all'], ['Body', 'a lion’s'], ['Head', 'a king’s'], ['Nose', 'missing, and nobody here did it']] },
    { id:'Valley temple', kind:'Temple', box:[1639, 1665, 717, 739], z:[Z, Z + 7], status:'open', rows:[['At', 'the foot of the causeway'], ['Built of', 'the quarry the Sphinx lies in']] }, { id:'The queens’ pyramids', kind:'Three small pyramids', box:[1728, 1748, 526, 600], z:[Z, Z + 13], status:'closed', rows:[['Height', '12 m each']] },
    { id:'Street of tombs', kind:'Mastabas', box:[1498, 1576, 504, 546], z:[Z, Z + 4], status:'quiet', rows:[['For', 'courtiers who wanted to stay close']] }, { id:'The camp', kind:'Tents and a well', box:[1470, 1518, 736, 764], z:[Z, Z + 5], status:'the kettle is on', rows:[['Tents', '4'], ['Water', 'from the well under the palms']] }, { id:'The dig', kind:'Excavation', box:[1391, 1426, 639, 659], z:[Z, Z + 4], status:() => { const h = hourAt(sim.t); return h > 6 && h < 18 ? 'twelve squares open' : 'covered for the night'; }, rows:[['Found today', 'a wall, two pots, somebody’s lunch']] }]);
  return { ground, peeks:[[G, great]], entities:() => [great, isle, ...isle.buildings, caravan, ...folk], vehicles:() => [caravan],
    update(dt: number) {
      const h = hourAt(sim.t); caravan.resting = h < 6 || h >= 20; if (!caravan.resting) { caravan.s += caravan.v * dt; if (caravan.s > road.length) { caravan.s -= road.length; caravan.laps++; } } if (!FAR || camels[0].g.visible) place();
      // the show: the light climbs, holds, runs round from one pyramid to the next, and falls back
      const on = showing(), t = sim.t * 0.9; bands.forEach((bs, k) => bs.forEach((b, i) => { const u = (t + k * 2.2) % 14; b.visible = on && (u < 8 ? i < u && i > u - 5 : u < 11 ? (i + Math.floor(t * 2.4)) % 2 === 0 : i === Math.floor((14 - u) * 2.7)); }));
      beams.forEach((b, k) => { b.visible = on; if (on) { b.position.copy(W(1704 + k * 3, 684, Z + 2)); b.rotation.y = Math.PI * 0.86 + 0.32 * Math.sin(sim.t * 0.5 + k * 2.1); b.rotation.z = 0.36 + 0.2 * Math.sin(sim.t * 0.37 + k * 1.3); } });
    },
    detail() { place(); } };
}
