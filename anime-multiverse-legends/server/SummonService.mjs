import {randomInt as cryptoRandomInt} from 'node:crypto';

export const SERVER_SUMMON_RATES=Object.freeze({legendary:500,elite:2500,rare:7000});
const CHARACTER_POOL=Object.freeze(['gojo','sukuna','luffy','goku']);

/**
 * Store contract: withTransaction(accountId, callback) must execute callback
 * atomically and persist the mutated account state before resolving.
 * Authentication is injected by the host API; never trust a client-supplied account id.
 */
export class SummonService{
 constructor({store,authenticate,randomInt=cryptoRandomInt,now=Date.now}){
  if(!store?.withTransaction||typeof authenticate!=='function')throw new TypeError('A transactional store and authenticator are required');
  this.store=store;this.authenticate=authenticate;this.randomInt=randomInt;this.now=now;
 }
 async summon({authorization,count=1}={}){
  const account=await this.authenticate(authorization);
  if(!account?.id)throw new Error('Unauthorized');
  if(![1,10].includes(count))throw new Error('Pull count must be 1 or 10');
  return this.store.withTransaction(String(account.id),async state=>{
   state.gems=Number.isFinite(state.gems)?state.gems:0;
   state.pity=Number.isInteger(state.pity)?state.pity:0;
   state.inventory=state.inventory&&typeof state.inventory==='object'?state.inventory:{};
   state.history=Array.isArray(state.history)?state.history:[];
   const cost=count*100;
   if(state.gems<cost)throw new Error('Not enough gems');
   state.gems-=cost;
   const pulls=[];
   for(let i=0;i<count;i++){
    const roll=this.randomInt(10000);
    let rarity;
    if(state.pity>=19||roll<SERVER_SUMMON_RATES.legendary){rarity='LEGENDARY';state.pity=0;}
    else if(roll<SERVER_SUMMON_RATES.legendary+SERVER_SUMMON_RATES.elite){rarity='ELITE';state.pity++;}
    else{rarity='RARE';state.pity++;}
    const characterId=CHARACTER_POOL[this.randomInt(CHARACTER_POOL.length)];
    const reward={rarity,characterId,createdAt:this.now()};
    pulls.push(reward);
    state.inventory[characterId]=(state.inventory[characterId]||0)+1;
    state.history.unshift(reward);
   }
   state.history=state.history.slice(0,100);
   return{pulls,gems:state.gems,pity:state.pity,inventory:{...state.inventory}};
  });
 }
}
