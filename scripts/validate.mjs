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
const roster = readFileSync('CharacterRoster.js', 'utf8');
const ai = readFileSync('CombatAI.js', 'utf8');
const mainSource = readFileSync('main.js', 'utf8');
const invariants = [
  [roster.includes('export const CHARACTER_ROSTER')&&roster.includes('export function getCharacterDefinition'), 'Character content must be defined in a reusable roster registry.'],
  [mainSource.includes("import { CHARACTER_ROSTER } from './CharacterRoster.js'")&&mainSource.includes('CHARACTER_ROSTER.gojo.requiredClips')&&mainSource.includes('CHARACTER_ROSTER.sukuna.requiredClips'), 'Initial fighters must load their assets and animation contracts from the roster registry.'],
  [roster.includes('requiredClips: Object.freeze')&&roster.includes('moveClips: Object.freeze'), 'Every roster entry must declare its required animation contract and move-to-clip mapping.'],
  [!combat.includes("if(f.id==='gojo')")&&!combat.includes("f.id==='gojo'?'void':'domain'")&&combat.includes('f.definition.moveClips[name]'), 'Combat animation and domain identity must come from character definitions, not character ID branches.'],
  [combat.includes("target.definition.passive==='infinity'")&&combat.includes('f.definition.domainHitEffect'), 'Character passives and domain impact effects must be roster-driven.'],
  [combat.includes('previousPosition:origin.clone()'), 'Projectiles must initialize swept-collision history.'],
  [combat.includes('closest.distanceTo(projectileTarget)'), 'Fast projectiles must use swept collision.'],
  [combat.includes('emitted<2'), 'Projectile trails must cap emissions after frame stalls.'],
  [combat.includes("['blue','red','purple','dismantle'].includes(moveName)&&spawnedEffect"), 'Blue, Red, Purple and Dismantle must create travelling projectiles.'],
  [combat.includes("['blue','red','purple','dismantle'].includes(m.name)&&m.projectile"), 'All travelling techniques must advance projectile motion.'],
  [combat.includes('guardForward.dot(toAttacker.normalize())>.18'), 'Manual guard must respect the defender facing direction.'],
  [combat.includes("m.name!=='domain'&&(manualGuardActive||infinityBlock)"), 'Only a correctly facing manual guard may block a normal attack.'],
  [vfx.includes('blueTrail')&&vfx.includes('redTrail'), 'Blue and Red must have dedicated energy trails.'],
  [mainSource.includes("import { CombatAI } from './CombatAI.js'")&&mainSource.includes('combatAI.update(p,enemy,dt,combat,loader)'), 'The match loop must delegate opponent decisions to the dedicated combat AI module.'],
  [ai.includes('export class CombatAI')&&ai.includes('chooseAttack')&&ai.includes('reactToThreat'), 'Combat AI must separate tactical offense and defensive threat reactions.'],
  [ai.includes("enemy.id === 'gojo'")&&ai.includes("add('purple'")&&ai.includes("add('dismantle'")&&ai.includes("add('cleave'"), 'Combat AI must preserve distinct Gojo and Sukuna move selection.'],
  [ai.includes('player.guardHeld')&&ai.includes('playerCritical')&&ai.includes('enemyCritical'), 'Combat AI must adapt decisions to player guard habits and both fighters health states.'],
  [ai.includes('impactFrames > reactionFrames')&&ai.includes('enemy.aiGuardTimer'), 'Combat AI defence must be bounded by telegraph timing and a finite guard window.'],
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
if (!failed) process.stdout.write(`\nValidation passed: ${jsFiles.length} JavaScript modules, ${new Set(selectors).size} DOM selectors, ${actions.size} touch actions and ${invariants.length} combat/VFX invariants.\n`);
process.exitCode = failed ? 1 : 0;
