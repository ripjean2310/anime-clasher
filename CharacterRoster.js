export const BASE_CHARACTER_CLIPS = Object.freeze([
  'Idle','Walk','Run','Dash','Guard','HitLight','HitHeavy','Knockdown','GetUp',
  'AttackLight_01','AttackLight_02','AttackLight_03'
]);

// Character-specific content lives here so new anime fighters can be added as data,
// without teaching the combat engine a new character ID or hard-coding its clips.
export const CHARACTER_ROSTER = Object.freeze({
  gojo: Object.freeze({
    id: 'gojo',
    displayName: 'Gojo Satoru',
    title: 'The Honored One',
    asset: './assets/characters/gojo/gojo.glb',
    teamColor: 'blue',
    requiredClips: Object.freeze([...BASE_CHARACTER_CLIPS,'Skill_Blue','Skill_Red','Skill_Purple','Domain_Activate','Domain_Loop','Victory']),
    moveClips: Object.freeze({
      light: 'AttackLight_01',
      blue: 'Skill_Blue',
      red: 'Skill_Red',
      purple: 'Skill_Purple',
      domain: 'Domain_Activate'
    }),
    domainEffect: 'void',
    domainHitEffect: 'voidPulse',
    passive: 'infinity',
    inputMoves: Object.freeze({ blue: 'blue', red: 'red', ultimate: 'purple', domain: 'domain' })
  }),
  sukuna: Object.freeze({
    id: 'sukuna',
    displayName: 'Ryomen Sukuna',
    title: 'King of Curses',
    asset: './assets/characters/sukuna/sukuna.glb',
    teamColor: 'red',
    requiredClips: Object.freeze([...BASE_CHARACTER_CLIPS,'Skill_Dismantle','Skill_Cleave','Domain_Activate','Domain_Loop','Victory']),
    moveClips: Object.freeze({
      light: 'AttackLight_01',
      dismantle: 'Skill_Dismantle',
      cleave: 'Skill_Cleave',
      domain: 'Domain_Activate'
    }),
    domainEffect: 'domain',
    domainHitEffect: 'dismantle',
    passive: null,
    inputMoves: Object.freeze({ blue: 'dismantle', red: 'cleave', ultimate: 'domain' })
  })
});

export function getCharacterDefinition(id) {
  const definition = CHARACTER_ROSTER[id];
  if (!definition) throw new Error('Unknown ANIME CLASH character: ' + id);
  return definition;
}

export function listCharacterDefinitions() {
  return Object.values(CHARACTER_ROSTER);
}
