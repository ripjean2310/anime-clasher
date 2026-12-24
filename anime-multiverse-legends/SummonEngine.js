// Offline prototype only. Production summons must call a server-authoritative endpoint.
export const SUMMON_RATES=Object.freeze({legendary:.05,elite:.25,rare:.70});
function safeStorage(){try{return globalThis.localStorage;}catch{return null;}}
export class SummonEngine{
 constructor(storage=safeStorage(),random=Math.random){this.storage=storage;this.random=random;this.state=this.load();}
 load(){try{const saved=JSON.parse(this.storage?.getItem('amvl-summon-state')||'null')||{};return{gems:Number.isFinite(saved.gems)?saved.gems:1000,pity:Number.isFinite(saved.pity)?saved.pity:0,history:Array.isArray(saved.history)?saved.history:[],inventory:saved.inventory&&typeof saved.inventory==='object'?saved.inventory:{}};}catch{return{gems:1000,pity:0,history:[],inventory:{}};}}
 save(){try{this.storage?.setItem('amvl-summon-state',JSON.stringify(this.state));}catch{}}
 pull(count=1){if(![1,10].includes(count))throw new Error('Pull count must be 1 or 10');const cost=count*100;if(this.state.gems<cost)throw new Error('Not enough gems');this.state.gems-=cost;const results=[];for(let i=0;i<count;i++){const roll=this.random();let rarity;if(this.state.pity>=19||roll<SUMMON_RATES.legendary){rarity='LEGENDARY';this.state.pity=0;}else if(roll<SUMMON_RATES.legendary+SUMMON_RATES.elite){rarity='ELITE';this.state.pity++;}else{rarity='RARE';this.state.pity++;}const roster=['gojo','sukuna','luffy','goku'];const characterId=roster[Math.floor(this.random()*roster.length)];const result={rarity,characterId,at:Date.now()};results.push(result);this.state.inventory[characterId]=(this.state.inventory[characterId]||0)+1;this.state.history.unshift(result);}this.state.history=this.state.history.slice(0,50);this.save();return results;}
}
// This client module is intentionally not a security boundary. Currency, RNG and pity must be authoritative on a trusted server before release.
