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
const invariants = [
  [combat.includes('previousPosition:origin.clone()'), 'Projectiles must initialize swept-collision history.'],
  [combat.includes('closest.distanceTo(projectileTarget)'), 'Fast projectiles must use swept collision.'],
  [combat.includes('emitted<2'), 'Projectile trails must cap emissions after frame stalls.'],
  [combat.includes("['blue','red','purple','dismantle'].includes(moveName)&&spawnedEffect"), 'Blue, Red, Purple and Dismantle must create travelling projectiles.'],
  [combat.includes("['blue','red','purple','dismantle'].includes(m.name)&&m.projectile"), 'All travelling techniques must advance projectile motion.'],
  [combat.includes('guardForward.dot(toAttacker.normalize())>.18'), 'Manual guard must respect the defender facing direction.'],
  [combat.includes("m.name!=='domain'&&(manualGuardActive||infinityBlock)"), 'Only a correctly facing manual guard may block a normal attack.'],
  [vfx.includes('blueTrail')&&vfx.includes('redTrail'), 'Blue and Red must have dedicated energy trails.'],
  [mainSource.includes('impactInFrames=incoming?incoming.def.startup-incoming.frame:Infinity')&&mainSource.includes('aiGuardTimer=Math.max(.16,Math.max(0,impactInFrames)/60+.12)'), 'Opponent defence must react to attack startup and estimated impact timing.'],
  [mainSource.includes('const punishWindow=p.state===\'Recovery\'||p.state===\'Blockstun\'||p.state===\'GetUp\'')&&mainSource.includes('candidates.sort((a,b)=>b.score-a.score)')&&mainSource.includes('const ready=name=>'), 'Opponent offense must score available moves by spacing, resources and punish opportunities.'],
  [mainSource.includes('add(\'purple\'')&&mainSource.includes('add(\'cleave\'')&&mainSource.includes('ready(\'domain\')'), 'Opponent move selection must cover both character kits and domain resource checks.'],
  [vfx.includes('Number.isFinite(effect.duration)'), 'VFX pressure must preserve persistent projectile effects.'],
  [vfx.includes('setPersistent(group)'), 'Projectile effects must support explicit persistence.'],
  [vfx.includes('remove(group)'), 'Projectile effects must support explicit cleanup.']
];
for (const [ok, message] of invariants) {
  if (!ok) {
    failed = true;
    process.stderr.write(`Combat/VFX invariant failed: ${message}\n`);
  }
}
const loader = readFileSync('CharacterLoader.js', 'utf8');
const loaderInvariants = [
  [loader.includes("requireRig=true"), 'Character loading must remain strict by default.'],
  [loader.includes('if(requireRig&&skinnedMeshes===0)throw new Error'), 'Playable characters must contain a skinned mesh and skeleton.'],
  [loader.includes('if(requireRig&&gltf.animations.length===0)throw new Error'), 'Playable characters must contain animation clips.'],
  [loader.includes('const missing = required.filter(n=>!clips.has(n))') && loader.includes('if(requireRig&&missing.length)throw new Error'), 'Missing required animation clips must reject a playable character.'],
  [loader.includes("GOJO:['Skill_Blue','Skill_Red','Skill_Purple','Domain_Activate','Domain_Loop','Victory']"), 'Gojo-specific animation contract must remain enforced.'],
  [loader.includes("SUKUNA:['Skill_Dismantle','Skill_Cleave','Domain_Activate','Domain_Loop','Victory']"), 'Sukuna-specific animation contract must remain enforced.'],
  [loader.includes("const BASE_REQUIRED = ['Idle','Walk','Run','Dash','Guard','HitLight','HitHeavy','Knockdown','GetUp','AttackLight_01','AttackLight_02','AttackLight_03']"), 'Both initial characters must retain the shared locomotion, reaction and light-combo clips.'],
  [loader.includes('if(requireRig&&(sourceSize.y<.6||sourceSize.y>4.5))throw new Error'), 'Playable character height bounds must remain enforced.']
];
for (const [ok, message] of loaderInvariants) {
  if (!ok) {
    failed = true;
    process.stderr.write(`Character loader invariant failed: ${message}\\n`);
  }
}
if (!failed) process.stdout.write(`\nValidation passed: ${jsFiles.length} JavaScript modules, ${new Set(selectors).size} DOM selectors, ${actions.size} touch actions and ${invariants.length} combat/VFX invariants and ${loaderInvariants.length} character-loader invariants.\n`);
process.exitCode = failed ? 1 : 0;
