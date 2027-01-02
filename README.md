# Gunnedah shot planner

A golf course planner and game for Gunnedah Golf Club, NSW. A plain static website: no server code, no account. Unofficial, not made by the club.

Plans, bag and scores are kept in each visitor's own browser. Starting club distances are typical 10-handicap figures.

Run it locally: `python -m http.server 8080` in this folder, then open http://localhost:8080

## What is in it

- **Hole:** every hole in 2D or 3D on surveyed ground, a plan for each shot, a strokes-lost heat map, a rangefinder, tree heights you can correct, and a flag you can move (the arrows, or Place and tap the green).
- **Play:** swing by touch or by swinging the phone. Real-time ball flight with wind, lie and spin, and TV-style cameras.
- **Fly over and My plan:** flights that start behind the tee and steer round the trees. My plan stops on each shot with the club, the front, flag and back distances and where to aim.
- **Walk:** the course at eye height with a laser rangefinder.
- **Wind, tees and flags:** tap the wind label. The hole picker shows your average on each hole and flies all 18.
- **Bag:** your clubs and distances, six outfits for the golfer, and a strike sound per kind of club. Record your own club or drop in a sound file; recordings stay in your browser.
- **Around the course:** streets, footpaths, the boundary fence, the clubhouse and the big golf ball at Links Road and George Street.

Flag positions are made up, not the club's pin sheet. The default strike sounds are modelled, not recordings.

## Sim mode: play it from a launch monitor

Press Shift+R on the page (or open it with `#sim`) for Sim mode. Two ways to get shots in:

- **No helper:** run [MLM2PRO Connector v2](https://github.com/Duwaynef/MLM2PRO-BT-APP) on the same PC and turn on its Phone & Tablet Page (port 8099). This page reads its read-only shot feed directly.
- **With Emancipator Connector+:** a web page cannot listen for it, so a small Windows helper does: `gunnedah-sim-helper.zip`, linked from the Sim panel.

The Sim panel also has a camera-kick switch and a Benchmark button that flies the hole once and reports frame times.

The helper listens on port 921 for any connector that speaks GSPro's Open Connect format, and also reads Emancipator Connector+'s shot history file. It answers only the PC it runs on and this page, and sends nothing to the internet. Both ways are tested with simulated connectors only.

## Credits

- Aerial photo, ground heights and lidar: State of New South Wales (Spatial Services), CC BY
- Dams and boundary: OpenStreetMap contributors, ODbL
- Streets and footpaths around the course: OpenStreetMap contributors, ODbL, moved onto the bitumen in the air photo
- Game-feel, camera, audio-mix and profiling practice follows two open skill packs: gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0) and majidmanzarpour/threejs-game-skills (MIT). Practice only; no code or assets were taken from either
- 5, 10 and 15 handicap spread: based on M. Broadie, Assessing Golfer Performance Using Golfmetrics, 2008
- Driver and iron strike recordings: OpenFairway (github.com/digitalhand/openfairway), MIT, see licences/openfairway-MIT.txt
- Garden plants, tussocks and sandstone: Poly Haven scans, CC0, by James Ray Cock, Jenelle van Heerden, Rico Cilliers, Rob Tuytel and Dario Barresi, thinned for the web
- Grass blades follow the procedural-grass-threejs skill by CK42BB, MIT
- Ground textures: ambientCG Grass004 and TerraBrush demo set, CC0
- Forecast: open-meteo.com
- 3D: three.js r160, MIT
- Clubhouse, tee furniture, cart and birds modelled with Sculta 0.6 (https://github.com/wrong-nebula/sculta), MIT
- Golfer: body mesh from Microsoft Rocketbox, MIT. The full swing is built from published tour averages (Sportsbox AI, GEARS, TPI and Cheetham's study of 94 PGA and European Tour players), with the positions in between fitted by eye. Putting stance from the CMU Graphics Lab Motion Capture Database: the data used in this project was obtained from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217
- Lie penalties: light rough, rough and sand speed follow GSPro's own figures as measured from its log by bpgpitt10/nova-v0. Bare dirt, leaf litter and sand spin are estimates
- Handicap scoring: putting, chipping and mishit rates for 5, 10 and 15 handicaps tuned to averages published by Shot Scope (via MyGolfSpy and Golf Monthly) and Arccos
