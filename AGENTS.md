<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Factory Yard: project guide

A live isometric seaside town drawn with three.js/WebGL in the hairline style of [ai-iso-skill](https://github.com/MrBongoC/ai-iso-skill). Goods go factory → warehouse along the main road of a small town, then down to a shop on the seafront, with hills behind and the sea in front. East of it, past a green belt, is Newhaven: a new city with a metro, a Metrobus, Newhaven Motors and a container port. A day passes in 6 minutes. There is no dashboard: you click anything and a card shows its live details. The README describes what the user sees; this file covers how the code works.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs dependencies. Needs Node 20 or later; Node 22 is used. |
| `npm run dev` | Dev server on <http://localhost:3000>. If another app holds port 3000, use `npm run dev -- --port 3100`. |
| `npm run build` | Type check and static export to `out/`, because `next.config.ts` sets `output: 'export'`. There is no server and there are no API routes. |
| `npm run preview` | Serves `out/`. |
| `npm run check` | Scope and load-order check of `yard/`, since the ported modules skip type checking. Run it after every edit. It catches missing imports and "cannot access X before initialization" cycles. |

There is no test runner. Verify in a real browser; see "Checking changes" below.

## Stack

Next 16 (App Router, Turbopack), React 19, TypeScript, and `three@0.186.1` from npm. DM Mono is self-hosted with `next/font/google`. Read `node_modules/next/dist/docs/` before using a Next API you haven't used here.

## Layout

| Path | Role |
| --- | --- |
| `app/layout.tsx` | Sets up the font, the `--font-dm-mono` variable, and an inline pre-paint script that restores the remembered ◐ theme from `localStorage['factory-yard-theme']`. |
| `app/globals.css` | Colour tokens. The theme tokens (`--bg`, `--line`, `--body`…) are read by the map. The `--page-*` tokens are for the HTML chrome only: they follow the theme by day and turn dark at night via `:root.after-dark`. |
| `components/YardFigure.tsx` | `'use client'`. Renders the plate's HTML once and calls `import('@/yard')` in an effect. |
| `yard/index.ts` | The entry, which runs once per page load. It creates the renderer, builds prototypes and the town, spawns everything in a fixed order, defines `sim.step`, warms up, then calls `initView()`. |
| `yard/view.ts` | `initView()`: camera and OrbitControls, hit-testing, selection, tags, card, reticle, route, look-inside, frame loop, keys, and `window.yard` under `?debug`. |
| `yard/shared.ts` | `$` (getElementById), `stage`, `canvas`, `scene`, `gfx`, and `hooks`, which lets the sim call into the view without importing it. |
| `yard/kernel/` | `iso.ts` (projection), `part.ts` (geometry builder), `path.ts` (`Path`: a filleted polyline walked by arc length), `graph.ts` (`Site` corridor graph with Dijkstra, `keepSide`), `math.ts` (seeded `rng`, `rand`, `pick`, `clamp`, `ease`). |
| `yard/theme.ts` | Token → material mapping, the `NIGHT` palette, `applyTheme()`, and `shade(n)`, the day/night blend. |
| `yard/layout.ts` | World constants and the coordinate table (where everything is), plus `ROADS` / `BLOCKS`, `onRoad`, `zAt`. |
| `yard/models/`, `yard/world/` | Builders for moving models and for the static town. |
| `yard/sim/` | `core` (clock, stats, `Pallet`, conveyor), `roads` (road rules), `cars`, `trucks` (holds), `forklifts`, `person`, `people` (shop, staff, shoppers, gate guard, walkers, bus riders), `police`, `fire` (the fire station, ENG-1, its watch, chimney fires), `works` (Car Works' line and lot), `train` (FRT-7), `boats`; for Newhaven: `newhaven` (its traffic, pavements, `Citizen`s, building cards), `metro`, `brt` (the Metrobus), `motors` (Newhaven Motors and CS-1), `port` (the container terminal); `windmill` (Knoll Mill and its miller), `f1` (Gull Bay Circuit's weekend), `joust` (the Millbrook tourney). |

The React component and the engine share a contract: the engine finds the plate's elements **by id**: `clock`, `stage`, `view`, `card`, `cardRows`, `note`, `readout`, `tagSel`, and the rest. React never re-renders the plate. Per-frame UI updates are imperative.

## Coordinates and drawing

- **Coordinates.** Scene code uses the skill's frame: +x east (down-right on screen), +y south toward the sea (down-left), +z up. `W(x, y, z)` maps that to three.js's y-up world. The orthographic camera looks down (-1,-1,-1), so only south faces (`FRONT`) and east faces (`SIDE`) are seen. Put doors, signs and windows that matter on those faces.
- **Sizes.** 1 unit = 1 m. The world is `WORLD`: x −60–2420 and y −84–960, the islands (`yard/isles.ts`) south of y 296 (the east country past x 1000, `EAST` in `land.ts`). The old town is x 0–440; the green belt of woods x 440–520; Newhaven (`CITY`) x 520–960; woods again to the east edge. The hills are at y < −4, the main road (Riverside Rd, Newhaven Blvd in Newhaven) at y 124–138, Market St (Exchange St) at y 198–212, Coast Rd (the Esplanade) at y 260–274, the beach at y 279–296 and the sea from y 296. Newhaven Motors stands on a terrace north of the railway (`MOTORS`), the port on land made out over the sea (`PORT`, y 279–340). The full table is at the top of `yard/layout.ts`.
- **The `Part` builder.** It collects faces and lines into a few draw calls. Shapes: `box(x,y,z,w,d,h,tone)`, `extrude`, `cylZ`, `cylY`, `geo`. Flat detail: `draw(M, segs)`, `rect2`, `fill2` and `text`, drawn in a face's local 2D units through `TOP`, `FRONT`, `SIDE` or `plane()`. Finish with `build(name)`.
- **Tones.** `n` is the normal body/deck. `k` is two-tone, for goods and uniforms. `l` (lamps) and `w` (windows) light up at night by themselves. `g` is glass, `gs` grass, `s` sand.
- **Lines.** Every line is a 1 CSS px `LineSegments2`. Faces are flat, unlit and opaque.
- **Colour.** Never hard-code colours in scene code; use tokens. `--live` is reserved for live state: the selection, the route, busy lamps, beacons, police lights, alarms and the lighthouse beam. `glow(group, on)` swaps a part's faces to the live fill.
- **Draw calls.** Keep the whole-plate home view at or below about 2.3k by day with the shadow pass (`renderer.info.render.calls`), and a place's own view well under that (Newhaven about 1.3k, the port about 550). Merge static things into one `Part`; things there are many of (pallets, parked cars, a tower's cars, the yard's boxes) use the single-fill tones or one shared part. Give moving pieces their own group only when they animate. Far zoom (`TINY`) swaps people for a one-part "lite" model; at `FAR` people go, cars and trains are lite, small text and close-set lines (line kinds `fine`, `hair`; `setTextFar`) and the port's ropes are left out, and tractors are one block each.
- **Lit tones.** `w`/`window` and `l`/`lamp` light up after dark; `screen` is a pierced screen's holes, dark by day and lit at night (Newhaven Central's lattice). A lit band too thin to see under its own outline is drawn with `{ lines:false }`.

## Simulation rules

- **Determinism.** The fixed step is `STEP = 1/60`. All randomness goes through `rng()`, seeded by `?seed=`, so never use `Math.random()`. Builders call `rand()` while constructing, so the order of construction in `yard/index.ts` changes what the town looks like. Add new things after existing ones unless you mean to change the town.
- **Time.** `hourAt(t)` maps sim time to the clock. The skip button eases `shift.h` toward `shift.goal`. `night()` is 0 by day, 1 by night, and eases through dusk (18:30–20:30) and dawn (05:00–07:00).
- **Entities.** Anything clickable has `kind`, `id`, `groups` (three.js groups with `userData.entity = this`), `pick` (a local anchor) and `info()`, which returns `{ kind, title, status, rows:[[k,v]…], bar?:{v,max,label} }`. They also have `readout()`, and optionally `route()` for the dashed route. Kinds in `STILL` (`view.ts`) can't be followed. When something leaves the scene, call `hooks.forget(this)`.
- **Look-inside buildings.** `group.userData.peek = { shell, cut, inside?, box:[x0,x1,y0,y1] }`, registered in `PEEK` in `view.ts`. The cut, a section drawing (walls cut low and hatched, roof as an outline), replaces the shell while the building, or anything whose bounds centre lies in `box`, is selected.
  - **Homes build their section lazily.** `peek.section(extra)` comes from `yard/world/interiors.ts` and returns the cut, the inside and the furniture's `spots`.
  - On open and close, the view calls `ent.peeked(on)`, and calls `ent.whileOpen()` every frame while the building is open.
  - `yard/sim/homes.ts` uses these hooks to place the residents who are home, posed by the hour.
  - Gardens of all homes share one static part (the `gardens` object in `index.ts`). Only the shells are per-home.
- **Card actions.** `info()` may return `actions:[[label, fn]]`. They render as buttons in the card footer; "Look inside" calls `hooks.lookInside(ent)`.
- **Vehicles.** `Car` follows a `Path` with `stops` (arrive/release/left) and `yields`. `Truck` loops are a `Path` plus `holds` built with `holdOn(path, x, y, {…})`. Collision avoidance is `clearAhead`, and anything stuck for 25–30 s "ghosts" past.
- **Street routing: `yard/sim/roadnet.ts`.**
  - The streets are right-hand lanes between junctions, the roundabout is its one-way movements, and the end of Orchard Lane is a turning loop.
  - `trip(from {x,y,h}, kerbStop(x, y))` returns points to drive. It never U-turns, except round the loop.
  - The courier uses it; the fire engine and police will too.
- **Courier: `yard/sim/courier.ts`.**
  - The flow is `orders` → `Staff.packOrder` → `Courier.dispatch` → `Courierman` → `house.parcels`.
  - A home's card gets an Order row and a Track action through `hooks.orderFor`; `hooks.track(ent)` selects, follows and zooms.
- **Cycles.** The simulation reaches things that import it (the courier, its orders) through `hooks` in `shared.ts`, not imports, so load order stays sound (`npm run check`).
- **People.** `Person` runs a step queue (`walk`, `go` (pavement walk that waits at kerbs), `wait`, `face`, `then`). Walkers route over the `PED` pavement graph between `portal()`s, chosen by `nextPortal()`.
  - Looks and outfits live in `OUTFITS` (`yard/models/people.ts`), and `PROTO.person[look][variant]` holds the built models.
  - `lookOf(look, id)` picks the variant and height from the id, so the same name always looks the same and no `rng()` is spent.
  - People use the single-fill tones `nb` / `kb`, which keeps them to about 12 draw calls each.
  - Limbs are the `legL`, `legR`, `armL` and `armR` groups. `sitOn(seat)` and `standUp()` handle seating, using `SEATS` in `sim/people.ts`.
- **Forklifts.** `dispatch()` picks a task, and `pickup()` / `dropAt()` turn it into steps. Slots come from `slotAt`, and the approach geometry from `LOC.*`.

## Code style

- Match the surrounding code: dense, terse, short names, and comments that say *why*, written as prose in the town's voice.
- Modules ported from the old single file start with `// @ts-nocheck`, because they were moved verbatim. New modules should be typed.
- The README is written for people, not agents: what you see, the controls, the places. Update it when behaviour changes.

## Checking changes

1. Run `npm run dev -- --port 3100` and open `http://localhost:3100/?debug=1` in Chrome. `window.yard` gives you:
   - `step(s)`, `skip(h)`, `select(id)`, `selected()`, `find(id)`, `all()`;
   - `look(x, y, zoomK)`, `view(i)`, `screenOf(id)`;
   - `drawCalls()`, which runs one frame and counts it (use it when the window is hidden, since Chrome holds animation frames there);
   - `sim`, `renderer`, `camera`, `controls`, `incident`, `bank`, `shop`, `whGate`, `RACK`, `SHELF`, `SPOTS`, `BUS_STOPS`.
2. To compare runs, pause (click `#pause`), then step `sim.step(1/60)` until `sim.t` reaches a target. The same seed always gives the same state.
3. Check the console for errors, and check draw calls and that nothing gets stuck after a long `step()`. Test both themes, day and night (`skip(12)`), and a 390 px wide window.
4. Run `npm run build` before committing.

## Git

- Work happens on `claude/adoring-goodall-e4y42o`. GitHub's `main` is kept in step with `git push origin HEAD:main`, which is a fast-forward. Push only when the owner asks.
- Write one commit per feature, with prose messages that say what changed for the viewer.

## Roadmap (agreed October 2026, in order)

Done:
- Phase 0: Next.js port with exact parity.
- Phase 1: night page frame, theme memory, WebGL context-loss handling.
- Phase 2: people redesign, with outfits, swinging arms and seated poses.
- Phase 3: Orchard Lane (`yard/world/orchard.ts`, `ORCHARD` in `layout.ts`), plus sections and residents for every house and villa.
- Phase 5: courier PKG-1, with online orders and tracking.
- Phase 6: the bank siege (`yard/sim/police.ts`).
  - The bank is a peek building (`BANK` in `world/town.ts`), and `route()` moves people through its doors and the counter gap.
  - Tellers keep its hours, and walkers visit through the `bank` portal.
  - The incident runs through the phases quiet → casing → alarm → siege → chase → done.
  - Four officers hold the posts left, right, back and east; front pair go in after a stand-off. (Rebuilt in Phase 22.)
- Phase 7: Sunset Pier (`yard/world/pier.ts` for models and the static pier, `yard/sim/fair.ts` for the rides and visitors).
  - People stand on pier decks via `DECKS` in `zAt`. A rider's walker is `hidden` while a small figure rides.
  - Rides close outside 10:00–23:00 and when `hooks.raining()`. Day-trippers come up off the beach.
- Phase 8: fishing (`yard/sim/fishing.ts`).
  - Kestrel is a state machine: moored → out → fishing → home → unloading. Her skipper is the resident of the "a fisherman" household.
  - The angler is a `Person` on the town pier.
- Phase 9: weather.
  - `yard/sim/weather.ts` holds the state: `kind` coming, `look` showing, `amount` easing. `hooks.raining()` is what the sim reads.
  - The visuals are in `yard/world/weatherfx.ts`: rain sized to the view, fog sheets.
  - Umbrellas are a person sub-group. Boats moor in rain, and debug `yard.weather(kind, secs)` sets the weather.
- Phase 4: Warehouse 01.
  - `RACK` now has rows A and B, three levels, 48 slots. `LOC.rack` faces by row, and forklifts have a telescoping `mast2`.
  - Shelving, a packing bench and pickers (`Picker`).
  - People inside a shut building are hidden via `hooks.closedAt`.
- Corner Market moved to the seafront, at Coast Rd and Hill Av (on Villa Eira's old lot), at the owner's request.
  - `buildShop` still draws in the old frame (x 362–394, y 94–112); the group is placed at `SX`, `SY` (and `CURB`). `SHELF` and `SHOP` are in town coordinates, and `shop.routeTo` / `routeOut` convert with `sx()`. A shop entity's `pick` stays in the local frame.
  - Box trucks come down Hill Av into the lay-by, leave along Coast Rd, and cross Riverside Rd from Harbour Av straight into the warehouse gate once the gate is open and both lanes are clear.
  - Customers and PKG-1 park in the seafront bays (y 274–276.6); the pavements step round the lay-by onto the forecourt, and a zebra crosses Coast Rd at x 399.
- Phase 10: Riverside Fire Station and ENG-1 (`yard/world/station.ts`, `yard/sim/fire.ts`, `STATION` in `layout.ts`), on the old shop site.
  - The station is a peek building: the engine hall with the rescue tender, the watch room, the mess, the drill tower. Its watch of four are `Firefighter`s who idle at their posts (`CREW`).
  - `blaze` runs quiet → burning → called → attack → steam → makeup → clear. Chimney positions come from `buildHouse` (`userData.chimney`); a burning house's household is `evacuated` (its `plan()` is empty) and stands on the pavement as `Evacuee`s.
  - ENG-1 (`FireEngine`, a `Car`) turns out to the apron's edge, takes the shorter way out (`trip` from either lane), pulls in at the kerb (`pullIn(pts, 2.2)`), and comes home to stop past the bay and back in along `STATION.reverse`, its rear leading.
  - While it backs up, `keepBack` (read by `clearAhead`) holds traffic further off. It reports four points along its rigid body, so traffic sees all of it at an angle.
  - Debug `yard.fire(id)`. A house card gets its fire rows and Track ENG-1 through `hooks.fireFor`.

- Phase 10b: Car Works (`yard/world/works.ts`, `yard/models/works.ts`, `yard/sim/works.ts`, `WORKS` in `layout.ts`).
  - The hall stands on a terrace: `hillHeight` is flat inside `WORKS.terrace` and eases back up round it; pines keep off it (`onTerrace`).
  - The line: `WORKS.stations` along `ly`. Every `TAKT` the bodies index together; `MAKES` says what each station turns a body into (blanks → panels → floor → frame → shell → closed → painted → wheels → complete), and `PROTO.body` holds a model per stage.
  - `ROBOTS` (built with the inside) are animated, with the press ram, the overhead buffer, the marriage lift, the test lamps and the AGVs, only while the hall is open (`works.whileOpen`). Bodies inside are hidden while it is shut.
  - Finished cars drive to the lot (`exitPts`) and are drawn merged into one part (`carInto`). A selected car stays its own model (`lot.kept`, via `hooks.isSelected`). A space counts as taken once a car sets off for it. A full lot holds the line; `lot.take()` is for the train.
  - View 6 and the Car Works nav button frame it; its card's Follow a new car tracks the body at the first station.

- Phase 11: FRT-7 (`yard/sim/train.ts`, `yard/models/train.ts`, `yard/world/rail.ts`, `RAIL` in `layout.ts`).
  - One `Path` (`RAIL_PATH`) from the east edge: along the foot of the hills, round the loop in the Plant 01 yard (fence gaps at its corners; the staff parking's north row and some trees gave way), and off the west edge. Vehicles stand on it by their `off` behind the front.
  - At Car Works (`S_WORKS`) cars come off the lot with `lot.take()` and a `Loader` backs each out (rear-led, like ENG-1) and drives it up the ramp to a carrier place. Loaded cars are drawn into the carrier (`carAlong`) unless followed.
  - At Plant 01 (`S_PLANT`), `hooks.train.loadable()` lets `dispatch()` load the flat wagons (`LOC.wagon`, from the lane at `RAIL.lane` reached by the corridor R1–R0). The priority is train, then flatbed, then belt; Plant 01 makes a pallet every 26 s so both get a share. It leaves when full or after 45 s with nothing in hand.
  - Pallets are four draw calls each (single-fill tones). Keep it so: the home view sits about 1.3–1.47k with the train in.

- Phase 12: the README covers everything above; `docs/factory-yard.png` and `docs/car-works.png` are captured from the static build (no dev badge) at 1600 × 1000.

The roadmap agreed in October 2026 is done. The full plan is in the owner's `~/.claude/plans/` file for this work.

## Newhaven (October 2026, after the roadmap)

- Phase 13: the plate widened to `WORLD`; woods round both towns (`yard/world/woods.ts`), hills along the whole north edge with terraces (`range.ts`).
- Phase 14: Newhaven (`yard/world/newhaven.ts`, `towers.ts`; `yard/sim/newhaven.ts`). Its pavements are their own graph (`CPED`), its people `Citizen`s choosing places with `nextCity` (weights by the hour and the rain). Through traffic runs between the towns via the roundabout's east arm.
- Phase 15: Newhaven Metro (`METRO` in `layout.ts`; `world/metro.ts`, `world/central.ts`, `sim/metro.ts`). A line's frame is (u along, v across, z); island platforms with screen doors; riders get their own height (`lz`) on escalators and platforms and are hidden only up there when a station is shut (`peek.hides`). Stations open when the camera comes in close (`peek.near`). A selection that turns into something else (a rider boarding) is kept with `hooks.handOff`.
  - Newhaven Central follows Zaha Hadid's financial-district metro station: `section(x)` and `shellAt(x, θ)` give the shell, its ribbons are paired waves along x (`WAVES`, `phase`), and `lattice(x, q)` says where the net is open. Line 2's platform there is u 168–226.
- Phase 16: the Metrobus (`sim/brt.ts`, `world/brt.ts`, `models/brt.ts`): articulated buses on one closed path round the busways, pushed into `sim.trucks`.
- Phase 17: Newhaven Motors (`world/motors.ts`, `models/motors.ts`, `sim/motors.ts`). CS-1 and FRT-7 share Car Works' lot through `lot.claim`/`lot.release`. Cars moved about by the staff are `Jockey`s (legs forward or back); one moves on the apron at a time (`apron`). A tower's lift runs a queue of store and fetch jobs; stored cars are drawn into one part per tower and resolved to the car on a click. Customers are `Citizen`s handed to `hooks.motorsVisit`; sold cars leave as `NewCar`s over the level crossing (`hooks.levelShut` holds pedestrians and `crossClear`).
- Phase 18: the port (`world/port.ts`, `models/port.ts`, `sim/port.ts`). Each ship-to-shore crane is paired with a yard gantry and two tractors; the tractors share one circuit (`LOOP`) and pass in a second lane. Exports go out to a tractor only once its crane is loading, so no tractor waits under a crane with one while the crane waits for an empty tractor. Boxes are `Cbox`es, drawn into the ship's cargo part and one part for the whole yard unless they move or are selected.
- Keys `7`–`9` and `P` and the nav buttons frame Newhaven, the metro, Motors and the port; `0` is still the whole map.
- Phase 19: the README covers all of it; `docs/newhaven.png` and `docs/port.png` are captured from the static build like the other figures.

## The east country (agreed October 2026, second round)

In order: 20 the land east and Line 1 out to it; 21 the farming village at the end of the line; 22 robbery crews (bank, Corner
Market, the port) with endings and a police helicopter (gunfire, nobody dies); 23 freight between Plant 01, Warehouse 01 and
the port; 24 Car Works' inside in detail; 25 an astronomy centre; 26 a Starship factory and launch site (researched first);
27 docs, figures, and one push of everything to `main` (the owner chose to push at the end).

- Phase 20: `WORLD.x1` is 1900. `yard/land.ts` is plain arithmetic, no scene: `natural(x, y)` (the hills band, Harrow Ridge,
  Raven Gorge along `gorgeC(y)`, High Moor with Beacon Hill, Long Edge, Millbrook), and three `Corridor`s
  sampled every metre, each sample `tunnel`, `carried` or `cut` by how far it lies under or over the land. The cut ones
  flatten the land to them; the result is a 5 × 4 m grid (`GRID`), read back on its own triangles by `landZ`, which
  layout's `zAt` uses east of x 1000. `range.ts` stops at x 1000 and takes `hillNatural` from here; the woods' loops still
  stop at 1000 (their `rand()` order is the town's), and trees under Line 1's new viaduct are drawn into a throwaway part.
  - Line 1 has `ext:{ u0, path, rise }`: past u 932 `metroAt` follows `L1X.path` (u is arc length, v to the right) and adds
    `l1Rise(u)` (its deck climbs at about 1 in 20). `Frame.box/long/end/uv` go through `at()`, so a station on an
    x-aligned straight of the path works as in town. Cars on it are posed at their height and pitched. Millbrook
    (`MILLBROOK`) is the terminus; the open line runs at 22 m/s. `world/east.ts` draws the land, the gorge, the woods
    beyond Newhaven, Line 1's runs (viaduct piers on the land, the arch over the gorge, portals with hoods), the Vale Road
    (`ROAD_PTS`, three hairpins, the suspension bridge, a tunnel, a curving viaduct) and the coast road's bridge.
  - `withHeights(path, zOf)` gives a `Path` its `zs(s)`; `Car.place` stands on it. Newhaven's `THROUGH` paths run the Vale
    Road's lanes (`offsetLine`), `COAST` and the customers' paths `coastZ`. FRT-7's route starts inside Harrow Ridge
    (`RAIL_EAST`); its track is drawn from `RAIL_PORTAL`.
  - `fitZoom` frames the whole plate; `baseZoom` the two towns, and the closest zoom, `hooks.track` and the debug
    `look(x, y, k)` go by it. Forklifts are not drawn at FAR. View 10 and key `E` frame the east.
- Phase 21: Millbrook (`world/village.ts`, `sim/village.ts`, `models/animals.ts`), an English farming village on the floor of
  Millbrook Vale (height 0) round the terminus; the owner asked for a Western village, and for English names across the
  east country. `VIL` and `HOUSES` hold where everything is; `LANES` are the lanes and farm tracks, made a `Site` with
  every T-junction split. People are `Villager`s with a role: `farm` hands come and go by the barn and work the fields,
  orchard and pens; `village` people keep to the green, the market, the store and the Plough (indoors means `hidden`);
  `visitor`s come off the metro (`hooks.villageArrive`) and go back to it. `nextSpot` weights places by the hour and by
  distance: walking is real speed and a day is six minutes, so a walk across the vale would take most of one. Animals
  are one part each (`Animal`): they wander a pen, graze, follow their keeper in a crowd (`slotFor`) or walk in line on
  the keeper's footsteps (`trail`); the shepherd has a dog, the flock grazes on the slope above the farm. The tractor
  runs one `Path` over the long field; finished lanes are drawn as furrows into a part rebuilt as it goes, cleared
  before dawn. `villageSys.detail()` re-places the animals and machines when the level of detail changes; they are not
  drawn at FAR. View 11 and key `V` frame it.
- Phase 22: crime (`sim/police.ts`, `models/heli.ts`). `JOBS` are the bank, Corner Market and the terminal (by night only:
  it sets out in the evening, since the drive and the work bring the break-in to near midnight). Each job has the
  getaway car's `lane` (or its own `approach`), a `focus`, `way(a, b)` (how to walk in and out: the bank's `route`, the
  shop's door, the terminal's fence cut and deck edge, `DECK_IN`), `work(c, k)`, `holds`, `giveUp` spots, the cars'
  `police` lanes and `posts`, the getaway `escape`, a `block`, `bail` paths and `foot` paths. A `plan` (`surrender`,
  `shootout`, `getaway`, `foot`) and, for a getaway, an `end` (`roadblock`, `bail`, `escape`) are drawn at the start.
  - Crew are `Crook`s (look `thief`, five outfits); officers are `Officer`s, from `PoliceCar`s POL-1–3 (POL-3 is made
    last, in `incident.extend`, since a car takes its plate from the town's random sequence). Everyone leaves a `trail`:
    a chaser follows the trail of the one on the run (straight at them when close with no wall between), and an
    officer far from the car walks back along their own. `reset(p)` clears a person's steps from inside one of their
    own steps.
  - Person stances: `stance` `'aim'` (arms out, the `gun` shown) or `'hands'`; `down` lays a person on their back. A
    walk point's fourth field puts them back on the ground (clears `lz`), for climbing down off the terminal's deck.
  - Police cars leave the yard westmost first and come back into the westmost free bay. On a call or a chase they look
    past traffic (`lookPast`, read by `clearAhead`) and keep behind the getaway car by `room()` (read by `Car.update`).
    A getaway car left behind is driven away along its run once it is over.
  - POL-AIR (`Heli`) sits on the helipad on the station roof, flies to `heliTarget()` (the scene, the getaway car, or
    whoever is running), circles at 40 m, and by night shines a searchlight (live hairlines). Gunfire is a pool of
    streaks and muzzle flashes (`FX`). The bank and shop open while robbed (`opened()`, read by the view's peek).
  - Debug `yard.robbery(job, plan, end)`.
- Phase 23: freight by box (`sim/freight.ts`). CTR-01 is a `Truck` of model `boxer`: `PROTO.tractor` with a skeletal trailer
  (`PROTO.skeletal`) and a `Cbox` from `port.newBox`, five pallet slots in a row inside it (`BOX_SLOTS`; pallets are
  2.4 m). Its loop (`boxVariant(bay, dock)`, `withHeights` for the ramp) shares the flatbeds' bays and docks, so the
  forklifts load and unload it as they do a flatbed. In the terminal it is driven by the port as a `Tractor` with
  `road` set (pair 2: block C, RTG 3): `port.reserve` puts a shadow on the circuit at the gate (holding the tractors
  behind) once `laneFree()`, `port.admit` sets it going when the truck gets there, and at `ROAD_OUT` it hands back
  (`fromPort`) and stays a shadow until the truck is clear. `Gantry.wants(T)` makes the gantry give a road truck an
  import after taking its export. The truck's `boxOn` / `boxOff` fill and empty the box (`IMPORTS`, a fourth SKU);
  `sim.stats.exported` / `imported` count them.
- Phase 24: Car Works' inside in detail (`world/works.ts`, animated in `sim/works.ts`'s `animate`). Static detail goes into
  the one `worksInside` part (columns, high-bay lamps in `l`, the air duct (`cylX`), cable tray, press shop, body shop,
  paint, assembly, end of line); what moves has its own group: the three press rams (`ram0`–`ram2`, struck in turn),
  the overhead crane (`crane` > `craneTrolley` > `craneHook`, `craneCable` scaled), the cells' turntables (half a turn
  each time the line moves, from `line.seq`), the tugger and its carts on the AGV loop, and the andon lamps. Robots
  added after the first twelve keep `ROBOTS`' order; the shift's later workers come after the first five. The open
  hall is about 1k draw calls (15 workers at a dozen each).
- Phase 25: Beacon Hill Observatory (`world/observatory.ts`, `sim/observatory.ts`; `OBS`, `DISH`, `OBS_ROAD` in `land.ts`).
  `natural()` levels the summit to `OBS.z` within `OBS.r` and eases back over `OBS.apron`; the land there is never drawn
  as snow, and trees keep off it and the dish's ground (`kept`). Observatory Road is a tightening spiral (`OBS_ROAD_PTS`)
  carved as a fourth `Corridor`. A dome (`buildDome`) is `az` (turned to `-az`) > `shell` with its slit at +x, `shutter`
  (`rotation.z` slides it over the top) and `alt` (the tube's altitude); `aim()` turns them toward a list of targets
  (bearings from north, `toAz`), parks them slit south and upright when shut, and follows `hooks.skyTarget()` (a point
  with a name) whenever it returns one: every instrument, the dish included. The main dome is a peek building (its
  drum is the shell; `peeked` also hides the dome itself); its peek box carries `z`, which `lookInside` frames by,
  and `VIEWS` entries may carry heights as a fifth and sixth field. The summit's buildings are one part, resolved to a
  card each by `resolve`. Visitors' cars (`role:'visitor'`) come out of the Vale Road's tunnel under Long Edge, since a
  drive from town would take hours.
- Phase 26: Gull Spit Starbase (`world/starbase.ts` with `SB`, `models/starship.ts`, `sim/starbase.ts`), on a spit made out over the
  sea (x 1296–1892, y 286–406). Researched from Starbase in Texas and Starship V3 (a 72 m booster with 33 Raptor 3s, a
  52 m ship with 6, 9 m across, rings of 1.8 m, a 146 m tower with chopsticks, Pad 2's cuboid mount and flame trench).
  - Production: `BOOSTER_PIECES` / `SHIP_PIECES` (barrels of four rings) are made one at a time by the Starfactory for
    whichever bay asked first (`want`, at most two ahead), carried by the barrel cart along `SB.apron`, and set on the
    stack by the bay's crane (`craneTake`; it comes down to meet the cart). Raptors are built on the shop's stands piece by
    piece (`RAPTOR.pieces`; `buildRaptor` keeps them separate, `raptorSolid` is one part for the cradles, the trolley and
    the lifts), taken six at a time by the trolley up `SB.alley`, and fitted from the lift under the stand, in the order
    of `BOOSTER_ENGINES` / `SHIP_ENGINES`. A finished stack becomes the whole vehicle's one part (`P.booster` / `P.ship`).
  - Movers crab between points and take turns on the road (`road` reservations by x range). The SPMT's jobs (`job()`):
    a flown booster off the mount to the garden (or on show after four flights), the next booster (a new one from Mega Bay
    1 first, else a readied one), the next ship. `transfer(r, 'up' | 'down')` queues the chopsticks' moves (`arms.steps`:
    swing `th` about the hinge, open `op`, carriage height `zc`); a held vehicle hangs by its `pins`.
  - The flight is scripted, not simulated: `ascent(t)` to staging at `TS`, then the ship on a constant acceleration and
    the booster on Hermite segments through `K` to the catch height, its attitude from keyed up-vectors (`att`). Plumes are
    live. In flight both are moved into `sky` (shared.ts), a scene the view draws after the main one with the plate's
    clipping planes off, so a rocket past the plate's edge is still drawn; hit-testing looks in it too. The camera stands
    5000 back (far 9000) so a rocket kilometres up is in front of it; following centres the selection's middle slid down
    the view ray, and while a followed thing is `aloft()` the view may leave the plate, easing back after. The frame
    time is never negative, and `renderer.info` is reset once a frame so `drawCalls()` counts both passes.
  - `hooks.skyTarget()` gives the observatory the stack in its last count, then the ship, then the booster coming home;
    the domes open for it by day. Debug `yard.launch()`. View 13 and key `S`; the home view is about 1.7k draw calls.
- Phase 27: the README covers phases 20–26; `docs/east.png` and `docs/starbase.png` are captured from the static build like the
  other figures (served from `out/`, `?debug=1`, the weather held clear through `yard.weatherState`).

## Knoll Mill and the circuit (November 2026)

The owner asked for a windmill and an F1 race track. In order: 28 the windmill; 29 the plate widened east and the
circuit built; 30 the race weekend run on it; 31 docs and figures. Nothing is pushed until the owner has seen it.

- Phase 28: Knoll Mill (`world/windmill.ts`, `sim/windmill.ts`; `MILL` in `land.ts`, which levels its knoll in
  `natural()` the way the observatory's summit is levelled), an English tower mill on the hillside above Millbrook's hay
  meadow. Everything is drawn in the mill's own frame (origin on the tower's axis at its floor); `FLOORS` are the five
  floors' heights, `bl(b, l)` places things in the section's frame (b back from the cut, away from the viewer; l along
  it). Opened, the tower is a vertical section: its near half taken away along the north-east–south-west line, every
  floor's far half with its machinery, the cap's shell hidden so the brake wheel shows. What turns: the cap (yawed to
  `weather.wind().dir`, a wind worked out from `sim.t` alone so it spends no random numbers), the fantail, the sails
  (braked to rest in a cross, shutters (`cloth`) open when stopped), and, only while open, the upright with its wallower
  and spur wheel, the stone nuts, the governor and the sack on the hoist. The miller (`look:'miller'`) walks his floors
  with a height of his own (`lz`), climbing the ladders slowly; `peek.hides` hides only those inside the walls. The
  windpump's fan now follows the same wind.
- Phase 29: the plate widened east to x 2420 (`EAST.x1`; `EAST.old` is the old edge, where the east country's tree and beach
  loops still stop so their `rand()` order is unchanged). The low hills at the east edge moved out to x 2352–2420, the hill
  band got more peaks, and the Vale Road runs on straight to the new edge (Newhaven's through traffic follows it). Gull Bay
  Circuit (`world/circuit.ts`) stands on the plain between: `TRACK` is a closed `Path` through `V`'s corners, each with a
  fillet of its own radius; `KAPPA` and `VPROF` are its curvature and fastest speed every metre (cornering, braking and
  accelerating limits, passed round the lap three times). The track is drawn from samples every 2 m: asphalt, edge lines,
  kerbs where the corner is tight, and on each side a run-off whose width is marched out until it meets another part of
  the track or something in `KEEP`; outside a corner it is asphalt then gravel and ends in a tyre wall, elsewhere a
  concrete wall, with a catch fence. The pit lane (`PIT_LANE`, and per garage `pitPaths(i)`: out, in, and through its box)
  runs in from Bay and out at the Mill Kink; the pit building is a peek building with all its garage doors in one group.
  The main grandstand has no roof, which would hide the grid. View 14 and key `R`.
- Phase 30: the weekend (`sim/f1.ts`, `models/f1.ts`). Each `Racer` is on the track (`s` along the lap, `off` to the right
  of the racing line, `d` its total distance) or on one of its pit paths (`ps`); in the pit lane its place on the lap is
  `pitS()`, so lap counting goes on through a stop. Speed is `vAt(s)` times `pace()` (by plan and tyre wear); a car closes
  up behind one in its lane, takes a tow and pulls out to pass where the next 70 m are fast, and slots onto the grid by
  coming down its middle. `race.phase` runs grid → formation → lights → race → finish → podium → closed on race day and
  practice → quali → closed the day after (`race.next`); the race is four laps, so it runs from about noon into the night.
  Spins (`spinAt`) and a rare stop for good are drawn at the line. Debug `yard.race(session)`.
- Phase 32 (asked for after: a jousting arena with knights like a page from a sixteenth-century tournament book, then a
  push of everything): the tiltyard (`world/joust.ts`, `JOUST`) on the common east of the Plough, where the woods'
  loops skip their trees (still drawing their random numbers). Knights are `models/joust.ts`: `buildDestrier(livery)`
  (caparison patterned `bendy`/`barry`/`paly`/`plain`, leg groups that gallop), `buildKnight` (the rider, his own group
  so he can be unhorsed: `scene.attach` and back with `remount`), `buildLance` (`whole`, `stub`, `splinters`), and a one
  part lite model for FAR. `sim/joust.ts` runs the day: bouts of two courses (a third if level), each course ready →
  charge → strike (outcomes drawn with `rng()`) → turn round the tilt's end; a knight keeps the tilt on his left. The
  herald and two squires are `Person`s (looks `herald`, `squire`); villagers come to watch through the `joust` spots,
  weighted by `hooks.joustOn()`. Debug `yard.joust()`.
- Renames (at the owner's request, no Arabic names anywhere): Sahel is Newhaven (`sim/newhaven.ts`, `world/newhaven.ts`,
  look `newhaven`), Najd Av is Highland Av, Souq St is Exchange St (`CITY.exchange`), the Corniche is the Esplanade
  (`CITY.esplanade`), Wadi Park is Stonebrook Park; the towers, ships and ports of call took English or other names, and
  the people of the town and the city English ones. Newhaven's people dress like everyone else's.

## Wonders and light (December 2026)

The owner asked for better graphics and new places, all in one pull request, then for a film of it. `isles` in `yard/index.ts`
lists the island systems; each returns `{ base, peeks, entities, vehicles, update, detail, frame? }` (`frame` runs once a
drawn frame, for what is laid out by hand). To add a place: its constants and outline in `isles.ts` (`isle(name, shore, z)`,
which `zAt` reads), a builder in `world/`, a system in `sim/`, a line in `isles`, a `VIEWS` entry, a key and a `STILL` kind in
`view.ts`, and a row in `PLACES` (`components/YardFigure.tsx`).

- Phase 33: light (`kernel/light.ts`). Shaders are patched onto the flat materials: `sunAt(h)` turns the sun, `Shadows` draws
  its own 2048 map of what is on `CAST_LAYER`, and a face away from the sun or in shadow is one step darker (`--shade`).
  `lampLight(x, y, z, r, even)` and `glint(...)` register lamps while building; `bakeLight(WORLD)` bakes them, and the distance
  to the shore, into one RGBA map a texel a metre, so call it after everything is built. The sea draws swell, surf along `LAND`
  and the lamps' streaks in its own shader. `world/headlights.ts` lights the road before each vehicle.
- Phase 34: the islands. `shore.ts` is outlines and distances; `landfall(poly)` tells the surf about land. Looks that need
  random numbers use `lcg(seed)` (`world/isle.ts`), never `rand()`, so the town stays as it was. `sim/folk.ts` is people on an
  island's paths, `sim/places.ts` one card per building of a merged part.
  - Rome (`ROME`), the pyramids (`GIZA`), the castle (`CASTLE`), the acropolis (`ACRO`), Mount Ember (`EMBER`, `RUNS`, `LAVA`).
    The ski runs are on the volcano because the northern peaks are too low for them.
  - The port's ship leaves by `OUT`, east then south at x 1000: she used to sail through Gull Spit. Keep islands clear of it.
- Phase 35: the football ground (`PITCH`, `world/stadium.ts`), after Al Janoub Stadium. `skin(h, t, k, lay)` is the shell: h the
  half, t along the arch, k down to the eaves, lay toward the fold. `stadiumShell(near)` is in two parts, so `peek` takes off
  only what stands before the pitch; `buildSail` is scaled out from the beam by the sim.
- Phase 36: Rosemarch (`ROSE`, `world/roses.ts`, `sim/roses.ts`). `Host` (`kernel/host.ts`) draws many small moving things in a
  few calls: parts are stamps, put down each frame into one mesh a fill and one a line. Use it for crowds that move; its
  meshes take no clicks. The battle's phases are muster, parley, arrows, melee, rout, triumph, truce, peace.
- Phase 37: Halcyon (`CITY2`, `world/flow.ts`, `world/halcyon.ts`, `sim/halcyon.ts`). `floors` lofts a building from a section
  `(angle, share of height)`; `tube`, `sheet` and `strip` do the rest. The buildings are original, in Zaha Hadid's manner; keep
  new ones so. `field` is a stream round the obstacles in `OBST`: its level lines are the ground's drawing (`levels`), its bands
  are planted (`band`), the blocks (`BLOCKS`) lie along it and people walk it (`GRAINS`). A new building goes in `OBST`.
- Phase 38: Halcyon Field (`FIELD`, `world/airport.ts`, `models/planes.ts`, `sim/airport.ts`). Everything on the ground moves one
  way round, and `runway(me)` keeps the runway to one at a time. A plane past the plate's edge is in `sky`.
- Phase 39: colour (`kernel/paint.ts`). Every triangle carries a paint number (`Part.ink` → the `aPaint` attribute; 0 takes the
  fill's own colour, `FILL_C`). It comes from the builder (`painted('leaf', () => …)` for everything drawn inside, `wearing({ body:'peach' }, …)`
  for some fills only) or, for a whole part, from the name it is built under (`scheme('names', { fill: paint })`; a list is dealt round).
  `Part.geo` paints crowns, pines, rocks and sunshades by their shape. Clones change paints with `repaint` (cars' `coat`, people's `dress`).
  `RICH` in `light.ts` is what the shaders add to the flat paints, in colour only: a tone for each way a face looks, mottled ground
  (`grain` fills), streaks of sky on `glass`, cloud shadows, the sea's depth; `skyOf(h)` is the sky behind the map.
  The shaders mix grey to paint by `uWash`, a circle on the screen; `uSky` gilds sunrise and sunset. A new thing needs a scheme, or it
  comes out cream. The mono map must not change: paints are never read there. `Host.put` takes a paint for unpainted stamps.
- The header's strip shows four places and follows the view; the list beside it has them all.
- `controls.update()` right after its target is set matters: before it the camera looks at the origin and `frame()` measures wrong.
- Views 15–23: Rome `C`, pyramids `Y`, castle `K`, acropolis `A`, football `G`, volcano `M`, battle `B`, Halcyon `H`, airport `L`.
