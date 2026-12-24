# ANIME CLASH — Roblox Studio vertical slice

This folder is a Roblox/Luau implementation separate from the existing Three.js browser prototype.

## Build and open
1. Install the Rojo CLI and the Rojo Studio plugin.
2. From this repository root run: `rojo build default.project.json -o anime-clash.rbxlx`.
3. Open `anime-clash.rbxlx` in Roblox Studio, or connect Rojo to an empty place and serve this project.
4. Press **Play**. Choose Gojo or Sukuna on the selection screen.
5. Fight the CPU. M1 attacks; Q/E/R are character-specific techniques; F Domain; hold G to guard/parry; Space to dash. During a Domain Clash, mash Space. Rematch appears after the round.

## Current prototype boundaries
- Server-authoritative health, energy, posture, hit validation, guard/parry, dash invulnerability, domain clash, CPU opponent and round lifecycle.
- Temporary R15 rigs are generated from Roblox's standard humanoid description and recolored per character. These are gameplay placeholders, not final anime models.
- This does not claim final animation, authentic voice, or final VFX. Roblox Studio Play testing is still required.
