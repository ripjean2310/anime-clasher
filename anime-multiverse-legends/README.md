# ANIME MULTIVERSE LEGENDS

Independent crossover anime combat prototype. Built with JavaScript modules and Three.js 0.170. The original ANIME CLASH root project remains separate.

## Current vertical slice
- Four distinct stylized procedural fighter rigs: Gojo, Sukuna, Luffy Gear Fifth-inspired version, and Goku.
- Three-character strike team selection, live opponent team, AI, character rotation and automatic KO handoff.
- Four action-card classes per character, energy costs, cooldowns, support effects, ultimate meter, delayed HP and hitstop.
- Perfect Vanish, forward dash with cooldown, cover-entry protection, responsive battle HUD, mobile touch movement and desktop hotkeys (WASD, 1–4 cards, Q switch, K guard, Space Vanish, L dash, U ultimate).
- Summon prototype with x1/x10 pulls, transparent rates, pity, local test wallet and history state.

## Run
Serve the repository root over HTTP, then open `/anime-multiverse-legends/` (GitHub Pages path after a Pages deployment) or serve this folder as the web root. Three.js is loaded from jsDelivr, so internet access is required.

## Honest limitations
- Procedural stylized rigs are development stand-ins, not official or production GLB character models.
- This first slice is a local single-player prototype. The summon module is explicitly offline-only; production currency, RNG, pity and inventory must be moved to an authenticated server.
- Online PvP, persistent player accounts, campaign, co-op bosses, audio assets and licensed character models are not included yet.
- Automated validation checks source contracts and integration markers; it is not a manual browser or iPhone playtest.
