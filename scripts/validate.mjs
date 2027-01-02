import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const jsFiles = readdirSync('.').filter(name => name.endsWith('.js'));
let failed = false;
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: readFileSync(file, 'utf8'), encoding: 'utf8'
  });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(`Syntax error in ${file}:\n${result.stderr}\n`);
  } else {
    process.stdout.write(`✓ ${file}\n`);
  }
}

const html = readFileSync('index.html', 'utf8');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const main = readFileSync('main.js', 'utf8');
const selectors = [...main.matchAll(/querySelector\(['"]#([\w-]+)['"]\)/g)].map(match => match[1]);
for (const id of new Set(selectors)) {
  if (!ids.has(id)) {
    failed = true;
    process.stderr.write(`Missing HTML element referenced by main.js: #${id}\n`);
  }
}
const actions = new Set([...html.matchAll(/data-action="([^"]+)"/g)].map(match => match[1]));
const handledActions = new Set([...main.matchAll(/action\.type==='([^']+)'/g)].map(match => match[1]));
for (const action of actions) {
  if (!handledActions.has(action)) {
    failed = true;
    process.stderr.write(`No main.js handler found for data-action="${action}"\n`);
  }
}
const combat = readFileSync('CombatSystem.js', 'utf8');
const vfx = readFileSync('VFXSystem.js', 'utf8');
const mainSource = readFileSync('main.js', 'utf8');
const renderPipeline = readFileSync('CinematicRenderPipeline.js', 'utf8');
const invariants = [
  [combat.includes('previousPosition:origin.clone()'), 'Projectiles must initialize swept-collision history.'],
  [combat.includes('closest.distanceTo(projectileTarget)'), 'Fast projectiles must use swept collision.'],
  [combat.includes('emitted<2'), 'Projectile trails must cap emissions after frame stalls.'],
  [combat.includes("['blue','red','purple','dismantle'].includes(moveName)&&spawnedEffect"), 'Blue, Red, Purple and Dismantle must create travelling projectiles.'],
  [combat.includes("['blue','red','purple','dismantle'].includes(m.name)&&m.projectile"), 'All travelling techniques must advance projectile motion.'],
  [combat.includes('guardForward.dot(toAttacker.normalize())>.18'), 'Manual guard must respect the defender facing direction.'],
  [combat.includes("m.name!=='domain'&&(manualGuardActive||infinityBlock)"), 'Only a correctly facing manual guard may block a normal attack.'],
  [vfx.includes('blueTrail')&&vfx.includes('redTrail'), 'Blue and Red must have dedicated energy trails.'],
  [vfx.includes('const lightProfiles={blue:') && vfx.includes('new THREE.PointLight(profile[0],profile[1],profile[2],2)') && vfx.includes('if(e.light)e.light.intensity='), 'Signature techniques and impact bursts must contribute animated local lighting.'],
  [mainSource.includes('impactInFrames=incoming?incoming.def.startup-incoming.frame:Infinity')&&mainSource.includes('aiGuardTimer=Math.max(.16,Math.max(0,impactInFrames)/60+.12)'), 'Opponent defence must react to attack startup and estimated impact timing.'],
  [mainSource.includes('const punishWindow=p.state===\'Recovery\'||p.state===\'Blockstun\'||p.state===\'GetUp\'')&&mainSource.includes('candidates.sort((a,b)=>b.score-a.score)')&&mainSource.includes('const ready=name=>'), 'Opponent offense must score available moves by spacing, resources and punish opportunities.'],
  [mainSource.includes('add(\'purple\'')&&mainSource.includes('add(\'cleave\'')&&mainSource.includes('ready(\'domain\')'), 'Opponent move selection must cover both character kits and domain resource checks.'],
  [vfx.includes('Number.isFinite(effect.duration)'), 'VFX pressure must preserve persistent projectile effects.'],
  [vfx.includes('setPersistent(group)'), 'Projectile effects must support explicit persistence.'],
  [vfx.includes('remove(group)'), 'Projectile effects must support explicit cleanup.'],
  [renderPipeline.includes('EffectComposer') && renderPipeline.includes('UnrealBloomPass') && renderPipeline.includes('SMAAPass'), 'Desktop rendering must include bloom and SMAA post-processing.'],
  [renderPipeline.includes('uVignette') && renderPipeline.includes('uGrain') && renderPipeline.includes('OutputPass'), 'Desktop rendering must include restrained cinematic finishing and correct output conversion.'],
  [mainSource.includes("import { CinematicRenderPipeline }") && mainSource.includes('renderPipeline.render(dt)'), 'The desktop render pipeline must be integrated into the main frame loop.'],
  [renderPipeline.includes('uImpact') && renderPipeline.includes('radial * split') && mainSource.includes('renderPipeline?.impact'), 'Combat hits must trigger short-lived cinematic screen feedback.'],
  [renderPipeline.includes('vUv - vec2(0.5)') && renderPipeline.includes('vec3(grain)') && renderPipeline.includes('1.0 - smoothstep(0.22, 1.12') && renderPipeline.includes('gl_FragCoord.xy + vec2(uTime * 37.0)'), 'The cinematic finish shader must use valid GLSL vector arithmetic and stable vignette interpolation.'],
  [vfx.includes('vUv-vec2(.5)') && !vfx.includes('vUv-.5') && !vfx.includes('smoothstep(.48,.12') && !vfx.includes('smoothstep(.52,.16') && !vfx.includes('smoothstep(.52,.06'), 'Ability shaders must use valid vector centering and ordered smoothstep edges.'],
  [readFileSync('CharacterLoader.js', 'utf8').includes("label==='GOJO'?0x8adfff:0xff536e") && readFileSync('CharacterLoader.js', 'utf8').includes('uAnimeRimStrength={value:.28}'), 'Gojo and Sukuna must use distinct character rim-light palettes.']
];
for (const [ok, message] of invariants) {
  if (!ok) {
    failed = true;
    process.stderr.write(`Combat/VFX invariant failed: ${message}\n`);
  }
}
if (!failed) process.stdout.write(`\nValidation passed: ${jsFiles.length} JavaScript modules, ${new Set(selectors).size} DOM selectors, ${actions.size} touch actions and ${invariants.length} combat/VFX invariants.\n`);
const inputLifecycle = readFileSync('InputController.js', 'utf8');
const lifecycleChecks = [
  [inputLifecycle.includes('releaseAll()') && inputLifecycle.includes("window.addEventListener('blur', () => this.releaseAll())"), 'Browser focus loss must clear held keyboard, pointer and touch input.'],
  [inputLifecycle.includes("window.addEventListener('pagehide', () => this.releaseAll())") && inputLifecycle.includes('if (document.hidden) this.releaseAll()'), 'Page navigation and hidden-tab suspension must release active controls.'],
  [inputLifecycle.includes("button.addEventListener('lostpointercapture', event => release(event))") && inputLifecycle.includes("stick.addEventListener('lostpointercapture', releaseStick)"), 'Lost pointer capture must release touch buttons and movement stick.'],
  [inputLifecycle.includes("this.actions.push({ type: 'guard', down: false })") && inputLifecycle.includes('this.actions.length = 0'), 'Input reset must discard stale commands and send a neutral guard state.'],
  [inputLifecycle.includes('this.mouseGuardPointer === event.pointerId') && inputLifecycle.includes("window.addEventListener('pointercancel', event =>"), 'Cancelled mouse guard pointers must not remain held.']
];
for (const [ok, message] of lifecycleChecks) {
  if (!ok) {
    failed = true;
    process.stderr.write('Input lifecycle invariant failed: ' + message + '\\n');
  }
}
if (!failed) process.stdout.write('Input lifecycle validation passed: ' + lifecycleChecks.length + ' focus and pointer-release invariants.\\n');

process.exitCode = failed ? 1 : 0;


const inputController = readFileSync('InputController.js', 'utf8');
const pcHtml = html;
const pcChecks = [
  [mainSource.includes("from './AIDifficulty.js'") && mainSource.includes('profile.think[0]') && mainSource.includes('profile.guard') && mainSource.includes('profile.moveSpeed') && pcHtml.includes('id="difficulty"'), 'Opponent difficulty must control reaction speed, defence and movement from the pre-match menu.'],
  [mainSource.includes("const profile=AI_DIFFICULTY[aiDifficulty];\n  enemy.aiClock") && mainSource.includes('guardChance=profile.guard') && mainSource.includes('dt*profile.moveSpeed'), 'AI difficulty profile must remain in scope for both defense and movement.'],
  [inputController.includes("event.button === 0") && inputController.includes("type: 'light'"), 'PC left mouse button must trigger a light attack.'],
  [inputController.includes("event.button === 2") && inputController.includes("type: 'guard'"), 'PC right mouse button must hold guard.'],
  [inputController.includes("event.button === 1") && inputController.includes("type: 'orbit'"), 'PC middle mouse drag must orbit the camera.'],
  [inputController.includes("'1': 'blue'") && inputController.includes("'2': 'red'") && inputController.includes("'3': 'ultimate'"), 'PC technique keys 1–3 must be mapped.'],
  [pcHtml.includes('CLIC IZQ.') && pcHtml.includes('CLIC DER.') && pcHtml.includes('WASD') && pcHtml.includes('ESC / P'), 'PC control legend must match the desktop input map.'],
  [pcHtml.includes('id="pause"') && pcHtml.includes('id="resume"') && mainSource.includes("key==='escape'||key==='p'") && mainSource.includes('started&&!paused&&combat'), 'Desktop pause must stop gameplay and resume from the pause overlay.'],
  [mainSource.includes('if(!paused){domainEnvironment.update(dt);atmosphere.update(dt);}') && mainSource.includes('}else if(!paused){simAccumulator=0;'), 'Paused gameplay must freeze animation and arena simulation.'],
  [readFileSync('style.css', 'utf8').includes('#touch{display:none!important}'), 'PC build must hide the touch HUD on desktop.']
];
for (const [ok, message] of pcChecks) {
  if (!ok) {
    failed = true;
    process.stderr.write(`PC input invariant failed: ${message}\\n`);
  }
}
if (!failed) process.stdout.write(`PC validation passed: ${pcChecks.length} desktop input/UI invariants.\\n`);

// Apply the final exit status after every validation group, including PC and input lifecycle checks.
process.exitCode = failed ? 1 : 0;
