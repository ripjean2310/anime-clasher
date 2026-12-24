export const CONFIG = {
  arena: { bounds: 18, floorY: 0, cameraDistance: 13, cameraHeight: 6.2 },
  combat: { fixedStep: 1/60, hitstopLight: .065, hitstopHeavy: .14, bufferFrames: 7 },
  assets: {
    gojo: './assets/characters/gojo/gojo.glb',
    sukuna: './assets/characters/sukuna/sukuna.glb',
    stage: './assets/stages/shinjuku_arena.glb'
  },
  clips: ['Idle','Walk','Run','Dash','Guard','HitLight','HitHeavy','Knockdown','GetUp',
    'AttackLight_01','AttackLight_02','AttackLight_03','Skill_Blue','Skill_Red','Skill_Purple',
    'Skill_Dismantle','Skill_Cleave','Domain_Activate','Domain_Loop','Finisher','Victory'],
  moves: {
    light:{startup:7,active:4,recovery:14,damage:45,range:2.25,cost:0,hitstop:.065,knockback:3},
    blue:{startup:22,active:12,recovery:30,damage:105,range:10,cost:18,hitstop:.10,knockback:7},
    red:{startup:28,active:10,recovery:36,damage:145,range:8,cost:25,hitstop:.13,knockback:11},
    purple:{startup:55,active:20,recovery:65,damage:320,range:16,cost:55,hitstop:.18,knockback:16},
    dismantle:{startup:10,active:6,recovery:19,damage:62,range:9,cost:10,hitstop:.07,knockback:5},\n    fuga:{startup:38,active:18,recovery:42,damage:235,range:13,cost:40,hitstop:.16,knockback:14},
    cleave:{startup:18,active:8,recovery:27,damage:115,range:3.2,cost:18,hitstop:.12,knockback:9},
    domain:{startup:80,active:180,recovery:55,damage:18,range:14,cost:65,hitstop:.08,knockback:1}
  }
};
