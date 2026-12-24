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
const rosterSlots = [...html.matchAll(/class="roster-slot ([^"]+)"/g)];
const playableSlots = rosterSlots.filter(match => match[1].includes('playable'));
const lockedSlots = rosterSlots.filter(match => match[1].includes('locked'));
if (rosterSlots.length !== 12 || playableSlots.length !== 2 || lockedSlots.length !== 10) {
  failed = true;
  process.stderr.write(`Character roster must contain 12 slots: 2 playable and 10 locked. Found ${rosterSlots.length}/${playableSlots.length}/${lockedSlots.length}.\\n`);
}
if (!html.includes('id="select-gojo"') || !html.includes('id="select-sukuna"') || !html.includes('aria-pressed="true"') || !html.includes('disabled aria-label="Slot 03')) {
  failed = true;
  process.stderr.write('Initial character roster must expose accessible Gojo/Sukuna selection and disabled future slots.\\n');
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
const mainSource = readFileSync('main.js', 'utf8');
const invariants = [
  [roster.includes('export const CHARACTER_ROSTER')&&roster.includes('export function getCharacterDefinition'), 'Character content must be defined in a reusable roster registry.'],
  [mainSource.includes("document.querySelectorAll('[data-character]')")&&mainSource.includes("id!=='gojo'&&id!=='sukuna'"), 'Only implemented roster characters may be selected; future slots remain inert.'],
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
if (!failed) process.stdout.write(`\nValidation passed: ${jsFiles.length} JavaScript modules, ${new Set(selectors).size} DOM selectors, ${actions.size} touch actions and ${invariants.length} combat/VFX invariants.\n`);
process.exitCode = failed ? 1 : 0;
