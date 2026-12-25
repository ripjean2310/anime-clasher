# ANIME CLASH — PC Edition

ANIME CLASH is a 3D anime fighting game for desktop browsers, built with Three.js and a modular character/combat pipeline.

## PC controls
- **WASD** — move
- **J** — light attack (alternative to left mouse)
- **K (hold)** — guard (alternative to right mouse)
- **Esc / P** — pause or resume
- **Left mouse button** — light attack
- **Right mouse button (hold)** — guard
- **Shift** or **L** — dash
- **1** — Gojo: Blue / Sukuna: Dismantle
- **2** — Gojo: Red / Sukuna: Cleave
- **3** — Gojo: Hollow Purple / Sukuna: Malevolent Shrine
- **4** — Gojo: Unlimited Void
- **Middle mouse drag** — orbit camera

## Run locally
Serve the repository over HTTP/HTTPS; do not open `index.html` using `file://`.

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in Chrome or another WebGL 2-capable desktop browser. Three.js is loaded from jsDelivr, so the first launch requires an internet connection.

## Match setup\n\nBefore entering a match, choose Gojo or Sukuna and set the opponent AI to Story, Standard or Expert. Difficulty changes decision intervals, defensive reactions, aggression and approach speed; it does not alter character damage or canonical move kits.\n\n## Desktop visual pipeline

The PC renderer now uses a dedicated Three.js post-processing chain: HDR-style Unreal Bloom for high-energy techniques, SMAA edge smoothing, subtle vignette/grain finishing, ACES tone mapping and adaptive render scaling for desktop GPUs. The arena lighting and character VFX remain real-time 3D effects, not pre-rendered video. These settings still need visual profiling on target hardware.

## Character asset requirements
The production character slots expect:
- `assets/characters/gojo/gojo.glb`
- `assets/characters/sukuna/sukuna.glb`

Each GLB must contain a humanoid skeleton, skinned meshes and the required animation clips. See [ASSET_CONTRACT.md](./ASSET_CONTRACT.md) and [docs/character-design/GOJO-SUKUNA-COMBAT-BIBLE.md](./docs/character-design/GOJO-SUKUNA-COMBAT-BIBLE.md).

**Important current limitation:** production GLB character models and their animation clips are not yet included. The game intentionally does not substitute simple geometric characters when those assets are missing. The current branch prepares the desktop control/UI build and keeps the production asset gate in place.

## Canon fidelity
The first playable roster is Gojo Satoru and Ryomen Sukuna. Character techniques are limited to the documented kits in the combat bible. Do not add invented abilities or lore. Balance values are implementation parameters, not claims about canonical power levels.

## Validation
Run `node scripts/validate.mjs` after installing Node.js. Automated validation checks module syntax, required DOM hooks and combat/VFX invariants; it is not a substitute for an in-browser playtest.
