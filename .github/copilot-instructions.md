# ANIME CLASH — repository instructions

## Product and quality bar
Build a polished 3D anime crossover fighting game for mobile Safari first, while retaining desktop support. The initial playable roster is Gojo and Sukuna. Keep character kits data-driven and modular so future anime characters can be added without rewriting the engine.

## Non-negotiable project constraints
- Preserve the current modular Three.js/WebGL architecture and existing working systems.
- Never replace Gojo or Sukuna with primitive meshes, capsules, mannequins, or other placeholder geometry. Real rigged GLB character assets are required.
- Never claim a feature, animation, sound, test, or device compatibility is complete unless it is present and verified.
- Do not download, copy, or commit copyrighted anime models, voices, music, or extracted game assets without a license or explicit authorization. Prefer original or properly licensed assets.
- Do not introduce paid services, paid APIs, subscriptions, or metered asset-generation jobs. Do not create secrets or ask the user to expose tokens/passwords.
- Do not weaken the strict GLB validation to make the game appear playable without required assets.
- Preserve iPhone touch controls, safe-area layout, performance safeguards, and desktop keyboard/mouse controls.

## Development workflow
1. Read README.md, ASSET_CONTRACT.md, config.js, and the relevant system modules before changing code.
2. Work in a dedicated branch and open a draft pull request; never push directly to main or auto-merge.
3. Make small, coherent changes. Avoid unrelated rewrites and dependency churn.
4. Run `node scripts/validate.mjs` and all relevant checks. Inspect GitHub Actions results. Add regression tests for every fixed bug where practical.
5. For gameplay changes, verify state transitions, frame data, resource costs, cooldowns, interruption, hitstop, projectile cleanup, and AI/player parity.
6. For visual/mobile changes, consider GPU cost, draw calls, overdraw, DPR, memory, and Safari/WebGL compatibility. Do not remove visual quality merely to hide performance problems; use scalable quality settings instead.
7. Report exactly what changed, what tests passed/failed, what remains blocked, and any manual iPhone/Safari test still required.

## Current asset reality
The project requires real rigged GLBs at the paths and with the clips documented in ASSET_CONTRACT.md. The repository currently does not contain the final Gojo/Sukuna GLBs or final Shinjuku stage GLB. Do not invent asset availability. Continue improving systems that can be validated without those files, and clearly flag the asset dependency.

## Priority order
1. Correctness and stability of combat, state transitions, collision, AI, and round flow.
2. Mobile Safari stability, responsive touch UI, performance and accessibility.
3. Animation/asset pipeline, VFX lifecycle, audio lifecycle and stage integration.
4. Visual polish and cinematic presentation without sacrificing readability or frame rate.
5. Maintainability, regression tests and developer documentation.
