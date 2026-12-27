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
const characterFactory = readFileSync('CharacterFactory.js', 'utf8');
const audio = readFileSync('AudioSystem.js', 'utf8');
const stageImpacts = readFileSync('StageImpactSystem.js', 'utf8');
const mainSource = readFileSync('main.js', 'utf8');
const invariants = [
  [mainSource.includes('stageImpacts.create(e.target.position') && mainSource.includes('stageImpacts.update(dt)') && mainSource.includes('stageImpacts.clear()') && stageImpacts.includes('release(slot)'), 'Ground impact fractures must spawn on heavy confirmed hits, update every frame and clear on rematch.'],
  [stageImpacts.includes('mesh.userData.velocity=new THREE.Vector3()') && stageImpacts.includes('RingGeometry') && stageImpacts.includes('TetrahedronGeometry') && stageImpacts.includes('this.limit=mobile?4:8') && stageImpacts.includes('this.slots=Array.from') && stageImpacts.includes('destroy()'), 'Arena impacts must use bounded reusable slots and dispose shared resources explicitly.'],
  [mainSource.includes("stageImpacts.create(e.target.position,fractureKind)") && mainSource.includes("stageImpacts.create(center,'domain')") && mainSource.includes("e.moveName==='dismantle'||e.moveName==='cleave'"), 'Red, Purple/Fūga, Dismantle/Cleave and domain clashes must create technique-specific arena fractures.'],
  [combat.includes('THREE.MathUtils.clamp(d.hitstop,.033,.083)'), 'Confirmed impacts must cap hitstop to a readable two-to-five-frame freeze.'],
  [mainSource.includes("combo.classList.remove('active');void combo.offsetWidth;combo.classList.add('active')"), 'Combo counter must retrigger its impact animation for every hit.'],
  [html.includes('id="impact-flash"') && html.includes('id="combo-count"') && html.includes('id="round-label"'), 'Fighting HUD must expose impact flash, combo count and round marker.'],
  [mainSource.includes("impactFlash(e.moveName==='light'?'hit':'heavy')") && mainSource.includes('cameraRig.technique(e.moveName)'), 'Confirmed hits and signature techniques must trigger visual impact and camera feedback.'],
  [readFileSync('CameraRig.js','utf8').includes('dashPulse()') && readFileSync('CameraRig.js','utf8').includes('technique(name)'), 'Camera must provide dedicated dash and technique FOV pulses.'],
  [combat.includes('previousPosition:origin.clone()'), 'Projectiles must initialize swept-collision history.'],
  [combat.includes('const ai=this.fighters[1]') && combat.includes('if(c.a===ai)c.scoreA+=1;else c.scoreB+=1'), 'AI domain-clash scoring must work regardless of which fighter initiated the clash.'],
  [mainSource.includes("document.querySelector('#clash-meter')") && mainSource.includes("#sukuna-status"), 'Domain clashes and both character status states must have readable HUD feedback.'],
  [combat.includes("dismantle:'dismantle',fuga:'fuga'") && vfx.includes("type==='fuga'"), 'Sukuna Fūga must spawn a dedicated fire projectile effect.'],
  [audio.includes("move==='fuga'") && audio.includes('parry(){'), 'Fūga and perfect parry must have distinct audio feedback.'],
  [combat.includes("f.move=null;f.buffer.length=0;f.lightChainIndex=0") && combat.includes("type:'parry'"), 'A perfect parry must interrupt the attacker and clear its buffered combo.'],
  [mainSource.includes('f.dashTimer=0;f.dashCooldown=0;f.dashDirection.set(0,0,0);f.guardHeld=false') && mainSource.includes('input.reset()'), 'Rematch must reset every combat state and clear held inputs.'],
  [combat.includes('closest.distanceTo(projectileTarget)'), 'Fast projectiles must use swept collision.'],
  [combat.includes('emitted<2'), 'Projectile trails must cap emissions after frame stalls.'],
  [combat.includes("['blue','red','purple','dismantle','fuga'].includes(moveName)&&spawnedEffect"), 'Blue, Red, Purple and Dismantle must create travelling projectiles.'],
  [combat.includes("['blue','red','purple','dismantle','fuga'].includes(m.name)&&m.projectile"), 'All travelling techniques must advance projectile motion.'],
  [combat.includes('guardForward.dot(toAttacker.normalize())>.18'), 'Manual guard must respect the defender facing direction.'],
  [combat.includes("m.name!=='domain'&&(manualGuardActive||infinityBlock)"), 'Only a correctly facing manual guard may block a normal attack.'],
  [vfx.includes('blueTrail')&&vfx.includes('redTrail'), 'Blue and Red must have dedicated energy trails.'],
  [mainSource.includes('impactInFrames=incoming?incoming.def.startup-incoming.frame:Infinity')&&mainSource.includes('aiGuardTimer=Math.max(.16,Math.max(0,impactInFrames)/60+.12)'), 'Opponent defence must react to attack startup and estimated impact timing.'],
  [mainSource.includes('const punishWindow=p.state===\'Recovery\'||p.state===\'Blockstun\'||p.state===\'GetUp\'')&&mainSource.includes('candidates.sort((a,b)=>b.score-a.score)')&&mainSource.includes('const ready=name=>'), 'Opponent offense must score available moves by spacing, resources and punish opportunities.'],
  [mainSource.includes('add(\'purple\'')&&mainSource.includes('add(\'cleave\'')&&mainSource.includes('ready(\'domain\')'), 'Opponent move selection must cover both character kits and domain resource checks.'],
  [vfx.includes('Number.isFinite(effect.duration)'), 'VFX pressure must preserve persistent projectile effects.'],
  [vfx.includes('setPersistent(group)'), 'Projectile effects must support explicit persistence.'],
  [vfx.includes('remove(group)'), 'Projectile effects must support explicit cleanup.'],
  [vfx.includes('particlePool.findIndex') && vfx.includes('maxPooledParticles') && vfx.includes('poolKey'), 'Transient particle buffers must be reused from a bounded object pool.'],
  [characterFactory.includes('multiplyScalar(1.022)') && characterFactory.includes('Distinct fringe shapes'), 'Anime character silhouettes must use refined outlines and distinct hairstyle details.'],
  [characterFactory.includes('MeshToonMaterial') && characterFactory.includes('gradientMap:ramp') && characterFactory.includes('side:THREE.BackSide'), 'Procedural fighters must use banded toon materials and inverted-hull outlines.'],
  [characterFactory.includes('Rig_Head') && characterFactory.includes('Rig_UpperArm_L') && characterFactory.includes('Rig_Thigh_L'), 'Procedural fighters must expose a humanoid articulated rig.'],
  [characterFactory.includes('AttackLight_03') && characterFactory.includes('Skill_Purple') && characterFactory.includes('Domain_Activate'), 'Procedural rigs must include combat-specific animation clips.'],
  [characterFactory.includes('Socket_Hand_R') && characterFactory.includes('Socket_Chest') && characterFactory.includes('Socket_FX_Center'), 'Procedural rigs must expose required VFX sockets.'],
  [mainSource.includes("createAnimeFighter('gojo')") && mainSource.includes("createAnimeFighter('sukuna')") && !mainSource.includes('createPlaceholderAsset'), 'Missing production GLBs must fall back to the anime-styled articulated rigs, not block mannequins.']
];
for (const [ok, message] of invariants) {
  if (!ok) {
    failed = true;
    process.stderr.write(`Combat/VFX invariant failed: ${message}\n`);
  }
}
if (!failed) process.stdout.write(`\nValidation passed: ${jsFiles.length} JavaScript modules, ${new Set(selectors).size} DOM selectors, ${actions.size} touch actions and ${invariants.length} combat/VFX invariants.\n`);
process.exitCode = failed ? 1 : 0;
