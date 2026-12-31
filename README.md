# Gunnedah shot planner

A golf course planner and game for Gunnedah Golf Club, NSW. A plain static website: no server code, no account. Unofficial, not made by the club.

Plans, bag and scores are kept in each visitor's own browser. Starting club distances are typical 10-handicap figures.

Run it locally: `python -m http.server 8080` in this folder, then open http://localhost:8080

## Sim mode: play it from a launch monitor

Press Shift+R on the page (or open it with `#sim`) for Sim mode. Two ways to get shots in:

- **No helper:** run [MLM2PRO Connector v2](https://github.com/Duwaynef/MLM2PRO-BT-APP) on the same PC and turn on its Phone & Tablet Page (port 8099). This page reads its read-only shot feed directly.
- **With Emancipator Connector+:** a web page cannot listen for it, so a small Windows helper does: `gunnedah-sim-helper.zip`, linked from the Sim panel.

The helper listens on port 921 for any connector that speaks GSPro's Open Connect format, and also reads Emancipator Connector+'s shot history file. It answers only the PC it runs on and this page, and sends nothing to the internet. Both ways are tested with simulated connectors only.

## Credits

- Aerial photo, ground heights and lidar: State of New South Wales (Spatial Services), CC BY
- Dams and boundary: OpenStreetMap contributors, ODbL
- Streets and footpaths around the course: OpenStreetMap contributors, ODbL, moved onto the bitumen in the air photo
- Game-feel, camera, audio-mix and profiling practice follows two open skill packs: gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0) and majidmanzarpour/threejs-game-skills (MIT). Practice only; no code or assets were taken from either
- Ground textures: ambientCG Grass004 and TerraBrush demo set, CC0
- Forecast: open-meteo.com
- 3D: three.js r160, MIT
- Clubhouse, tee furniture, cart and birds modelled with Sculta 0.6 (https://github.com/wrong-nebula/sculta), MIT
- Golfer: body mesh from Microsoft Rocketbox, MIT. Swing and putting stance from the CMU Graphics Lab Motion Capture Database: the data used in this project was obtained from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217
