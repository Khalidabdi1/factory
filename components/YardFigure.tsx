'use client';

import { useEffect } from 'react';

const LABEL = 'Isometric town, live, through a day and a night: a factory, a warehouse and a shop on the main road, a town of streets, houses and villas, hills behind and the sea in front. Forklifts load pallets onto flatbed trucks, a guard opens the warehouse gate, covered trucks take the goods to the shop, a bus runs its line, people walk the streets, and when someone tries to rob the bank the police come. Out in the bay are islands: the Colosseum, the pyramids, a castle, an acropolis, a football ground, a volcano, two castles at war, and a city of the day after tomorrow with its airport. Drag to pan, scroll or pinch to zoom, click anything for details; a selected vehicle shows its route. Keys: 1 to 5 jump to the factory, warehouse, shop, town and coast, 0 shows the whole map, N skips six hours, [ and ] cycle through vehicles, F follows the selection, Escape closes it, Space pauses.';

// The places the header can take you to: the view's number (VIEWS in yard/view.ts), its short name, what it is and its key.
// Four show at a time, in a strip to scroll along; the list beside it has them all.
const PLACES: [string, [number, string, string][]][] = [
  ['The town', [[0, 'Factory', 'Plant 01 (1)'], [1, 'Warehouse', 'Warehouse 01 (2)'], [2, 'Shop', 'Corner Market (3)'], [3, 'Town', 'Streets and houses (4)'], [4, 'Coast', 'The seafront and the pier (5)'], [5, 'Car Works', 'Where the cars are made (6)']]],
  ['Newhaven', [[6, 'Newhaven', 'The city (7)'], [7, 'Metro', 'Newhaven Metro (8)'], [8, 'Motors', 'Newhaven Motors (9)'], [9, 'Port', 'The container port (P)']]],
  ['The east', [[10, 'East', 'The east country (E)'], [11, 'Village', 'Millbrook (V)'], [12, 'Sky', 'Beacon Hill Observatory (O)'], [13, 'Starbase', 'Gull Spit Starbase (S)'], [14, 'Circuit', 'Gull Bay Circuit (R)']]],
  ['The islands', [[15, 'Rome', 'Isola Romana and the Colosseum (C)'], [16, 'Pyramids', 'The Desert Isle (Y)'], [17, 'Castle', 'Castle Rock (K)'], [18, 'Acropolis', 'Temple Rock (A)'], [19, 'Football', 'Harbour Point stadium (G)'], [20, 'Volcano', 'Mount Ember and its ski runs (M)'], [21, 'Battle', 'Rosemarch, two castles at war (B)']]],
  ['The new city', [[22, 'Halcyon', 'The city of the day after tomorrow (H)'], [23, 'Airport', 'Halcyon Field (L)']]],
];

// The plate around the map. React draws it once; the yard engine (loaded only in the browser) finds its parts by id
// and drives them from then on, so nothing here re-renders while the town runs.
export default function YardFigure() {
  useEffect(() => {
    // a dynamic import runs the engine once per page load, even when Strict Mode mounts this twice
    import('@/yard').catch(err => console.error('Factory Yard failed to start', err));
  }, []);

  return (
    <figure>
      <div className="cap">
        <span className="hi">Fig 1 · <span id="clock">10:00</span><span id="phase" /></span>
        <nav className="places" aria-label="Places">
          <button id="sitesPrev" className="step" title="Earlier places" aria-label="Earlier places"><svg viewBox="0 0 16 16"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg></button>
          <div className="sites" id="sites">
            {PLACES.flatMap(([, list]) => list).map(([view, name, title]) => <button key={view} data-view={view} title={title}>{name}</button>)}
          </div>
          <button id="sitesNext" className="step" title="More places" aria-label="More places"><svg viewBox="0 0 16 16"><path d="M6 3.5 10.5 8 6 12.5" /></svg></button>
          <span className="pick">
            <select id="sitesAll" aria-label="All places" defaultValue="">
              <option value="">All places</option>
              {PLACES.map(([group, list]) => <optgroup key={group} label={group}>{list.map(([view, name, title]) => <option key={view} value={view}>{name === title ? name : `${name} · ${title.replace(/ \(.\)$/, '')}`}</option>)}</optgroup>)}
            </select>
            <svg viewBox="0 0 16 16"><path d="M4.5 6.5 8 10l3.5-3.5" /></svg>
          </span>
        </nav>
      </div>
      <div className="stage" id="stage">
        <canvas id="view" tabIndex={0} role="img" aria-label={LABEL} />
        <div className="tools" id="tools">
          <button id="zoomIn" title="Zoom in (+)" aria-label="Zoom in"><svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" /></svg></button>
          <button id="zoomOut" title="Zoom out (−)" aria-label="Zoom out"><svg viewBox="0 0 16 16"><path d="M3 8h10" /></svg></button>
          <button id="home" title="Reset view (0)" aria-label="Reset view"><svg viewBox="0 0 16 16"><path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h8V6.5" /></svg></button>
          <span className="gap" />
          <button id="pause" title="Pause (Space)" aria-label="Pause" aria-pressed="false"><svg viewBox="0 0 16 16"><path d="M5.5 3.5v9M10.5 3.5v9" /></svg></button>
          <button id="theme" title="Light or dark (T)" aria-label="Switch light or dark theme"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" /><path d="M8 3a5 5 0 0 0 0 10z" fill="currentColor" /></svg></button>
          <button id="colour" title="Colour (U)" aria-label="Show in colour" aria-pressed="false"><svg viewBox="0 0 16 16"><circle cx="8" cy="5.8" r="3.3" /><circle cx="5.6" cy="9.9" r="3.3" /><circle cx="10.4" cy="9.9" r="3.3" /></svg></button>
          <button id="time" title="Skip ahead 6 hours (N)" aria-label="Skip ahead six hours"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.5" /><path d="M8 4.8V8l2.2 1.6" /></svg></button>
        </div>
        <div className="tag hover" id="tagHover" hidden />
        <div className="tag" id="tagSel" hidden />
        <div className="tag stop" id="tagStop" hidden />
        <aside className="card" id="card" role="region" aria-label="Selection details" hidden>
          <div className="head"><span id="cardKind" /><button id="cardClose" aria-label="Close details" title="Close (Esc)">×</button></div>
          <div className="title" id="cardTitle" />
          <div className="status" id="cardStatus" />
          <div className="bar" id="cardBar" hidden><span /><div><i /></div></div>
          <dl id="cardRows" />
          <div className="foot" id="cardFoot"><button id="cardFollow" aria-pressed="false" title="Follow (F)">Follow</button></div>
        </aside>
        <p className="note" id="note" hidden />
      </div>
      <div className="cap">
        <span className="fine">Drag to pan · scroll to zoom · click anything</span>
        <span className="coarse">Drag to pan · pinch to zoom · tap anything</span>
        <span className="hi" id="readout">loading</span>
      </div>
    </figure>
  );
}
