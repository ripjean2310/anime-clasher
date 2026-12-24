import * as THREE from 'three';
import { CONFIG } from './config.js';

const clampArena = fighter => {
  fighter.position.x = THREE.MathUtils.clamp(fighter.position.x, -18, 18);
  fighter.position.z = THREE.MathUtils.clamp(fighter.position.z, -13, 13);
};

export class CombatAI {
  update(player, enemy, dt, combat, loader) {
    if (!player || !enemy || enemy.move || enemy.hp <= 0 ||
        ['Hitstun','Blockstun','Knockdown','GetUp'].includes(enemy.state) ||
        enemy.knockdownTimer > 0 || enemy.getUpTimer > 0 || enemy.stunTimer > 0) return;

    const offset = player.position.clone().sub(enemy.position);
    offset.y = 0;
    const distance = offset.length();
    if (distance > 1e-5) enemy.root.lookAt(player.position.x, enemy.position.y, player.position.z);

    enemy.aiClock = Math.max(0, (enemy.aiClock || 0) - dt);
    if (enemy.aiClock === 0) {
      enemy.aiClock = .2 + Math.random() * .13;
      this.chooseAttack(player, enemy, distance, combat);
    }

    enemy.aiGuardTimer = Math.max(0, (enemy.aiGuardTimer || 0) - dt);
    if (enemy.aiGuardTimer === 0) enemy.guardHeld = false;
    this.reactToThreat(player, enemy, distance);

    if (!enemy.move) {
      const preferredRange = enemy.id === 'gojo' ? 5.1 : 2.65;
      if (!enemy.guardHeld && distance > preferredRange + .45) {
        const direction = offset.normalize();
        enemy.position.addScaledVector(direction, Math.min(distance - preferredRange, dt * 2.8));
        loader.play(enemy.asset, 'Run', { fade: .18 });
      } else if (!enemy.guardHeld && distance < preferredRange - .8 && !player.guardHeld) {
        const retreat = offset.normalize().negate();
        enemy.position.addScaledVector(retreat, Math.min(preferredRange - distance, dt * 1.35));
        loader.play(enemy.asset, 'Walk', { fade: .18 });
      } else if (enemy.guardHeld) {
        loader.play(enemy.asset, 'Guard', { fade: .12 });
      } else {
        loader.play(enemy.asset, 'Idle', { fade: .2 });
      }
      clampArena(enemy);
    }
  }

  chooseAttack(player, enemy, distance, combat) {
    const punish = player.state === 'Recovery' || player.state === 'Blockstun' ||
      player.state === 'GetUp' || (player.move && player.move.frame > player.move.def.startup + player.move.def.active);
    const playerCritical = player.hp < 360;
    const enemyCritical = enemy.hp < 280;
    const ready = name => CONFIG.moves[name] &&
      (enemy.cooldowns[name] || 0) <= 0 && enemy.ce >= CONFIG.moves[name].cost;
    const candidates = [];
    const add = (name, base, min, max, context = 0) => {
      if (ready(name) && distance >= min && distance <= max) {
        const guardRead = player.guardHeld ? (['blue','dismantle','purple'].includes(name) ? .32 : -.28) : 0;
        candidates.push({ name, score: base + context + guardRead + (Math.random() - .5) * .1 });
      }
    };

    if (enemy.id === 'gojo') {
      add('light', 1.85, 0, 2.8, punish ? .95 : 0);
      add('blue', 1.25, 2.2, 10, (distance > 4 ? .45 : 0) + (punish ? .45 : 0));
      add('red', 1.15, 2.7, 8, (distance < 5 ? .25 : 0) + (punish ? .35 : 0));
      add('purple', .55, 5.5, 15, (playerCritical ? 1.05 : 0) + (punish ? .55 : 0));
    } else {
      add('light', 1.8, 0, 2.65, punish ? .9 : 0);
      add('cleave', 1.65, 0, 3.2, (distance < 2.6 ? .4 : 0) + (punish ? .6 : 0));
      add('dismantle', 1.3, 2.4, 9, (distance > 4 ? .45 : 0) + (punish ? .4 : 0));
    }

    if (ready('domain') && distance < 13 && enemy.ce >= CONFIG.moves.domain.cost + 8 &&
        (playerCritical || enemyCritical || (punish && distance < 10))) {
      candidates.push({ name: 'domain', score: 1.05 + (playerCritical ? .65 : 0) +
        (enemyCritical ? .35 : 0) + (punish ? .4 : 0) });
    }

    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];
    const aggression = enemyCritical ? .84 : .7;
    if (best && best.score > 1.35 && Math.random() < aggression) combat.request(enemy, best.name);
  }

  reactToThreat(player, enemy, distance) {
    if (enemy.move) return;
    const incoming = player.move;
    if (!incoming || enemy.guardHeld || enemy.guard <= 0) return;
    const impactFrames = incoming.def.startup - incoming.frame;
    const active = incoming.frame <= incoming.def.startup + incoming.def.active;
    const range = incoming.projectile ? 12 : Math.min(incoming.def.range, 7);
    const reactionFrames = enemy.hp < 280 ? 15 : 10;
    if (!active || impactFrames > reactionFrames || distance > range) return;

    const characterReaction = enemy.id === 'gojo' ? .68 : .54;
    const composureBonus = enemy.hp < 280 ? .12 : 0;
    if (Math.random() < characterReaction + composureBonus) {
      enemy.guardHeld = true;
      enemy.aiGuardTimer = Math.max(.16, Math.max(0, impactFrames) / 60 + .12);
    }
  }
}
