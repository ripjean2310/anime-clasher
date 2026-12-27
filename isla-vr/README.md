# ISLA VR — WebXR prototype 0.1

A separate browser-based prototype for Meta Quest 2. This folder does not replace the existing Anime Clash project.

## Current prototype
- Three.js scene with a small island, trees, ruins and a training platform.
- WebXR immersive-VR entry attempt through Meta Quest Browser.
- Controller ray visuals.
- Basic spell selection (Blue, Red, Hollow Purple, Infinity).
- Interactive in-world-style book UI with power and weapon tabs.
- Experimental Web Speech API voice commands.

## Important limitations
- This is an early browser prototype, not a native Quest APK.
- Voice recognition depends on browser support and microphone permissions; it is not guaranteed on Quest Browser.
- The book is currently a 2D HUD panel, not yet a physically held 3D book.
- Spell effects are placeholders, not final anime-quality VFX.
- No enemy AI, weapon physics, hand grabbing or full locomotion yet.
- Not yet tested on a physical Quest 2.

## Run
Serve this directory over HTTPS. GitHub Pages can host it once enabled for the repository. Open the published `/isla-vr/` URL in Meta Quest Browser.

## Next
1. Verify immersive-vr session on Quest 2.
2. Verify microphone and speech recognition.
3. Add tracked controller locomotion and grab interactions.
4. Replace HUD book with a 3D hand-held book.
5. Build physical weapons and combat interactions.
