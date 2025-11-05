import { Ticker, Application, Sprite } from 'pixi.js';
// Імпортуємо 'Hitbox' та 'Aura'
import type { Player, PlayerStats, Hitbox, Enemy, Aura } from '../../types/types';
import { activeHitboxes, enemies, aura } from '../entities';
import { checkCollision, createHitbox } from '../utils';
import { ENEMY_GENERAL_HIT_COOLDOWN } from '../config';

export const updateBasicAttack = (app: Application, player: Player, playerStats: PlayerStats, ticker: Ticker) => {
    if (playerStats.attackTimer > 0) {
        playerStats.attackTimer -= ticker.deltaTime;
        return;
    }
    if (playerStats.attackLevel === 0) {
        return;
    }

    playerStats.attackTimer = playerStats.attackCooldown;

    const attackVisual = Sprite.from('attack_slash');
    attackVisual.anchor.set(0.5);
    attackVisual.scale.set(0.3);
    attackVisual.tint = 0x00CCFF;

    const hitboxWidth = playerStats.attackHitboxWidth * 1.5;


    const offsetX = (playerStats.attackHitboxWidth / 2) * 0.5;


    const hitbox = createHitbox(
        hitboxWidth,
        playerStats.attackHitboxHeight,
        0x00CCFF
    ) as Hitbox;


    if (player.scale.x > 0) { // Гравець дивиться вправо
        attackVisual.x = player.x - offsetX;
        hitbox.x = player.x - offsetX; // <--- Прив'язуємо хітбокс
        attackVisual.scale.x = -Math.abs(attackVisual.scale.x);
        attackVisual.rotation = Math.PI - 0.6;
    } else {
        attackVisual.x = player.x + offsetX;
        hitbox.x = player.x + offsetX;
        attackVisual.scale.x = Math.abs(attackVisual.scale.x);
        attackVisual.rotation = Math.PI + 0.6;
    }

    attackVisual.y = player.y;
    hitbox.y = player.y;

    hitbox.damage = playerStats.attackDamage;
    hitbox.lifetime = 15;
    hitbox.enemiesHit = [];
    hitbox.visual = attackVisual;

    app.stage.addChild(attackVisual);
    app.stage.addChild(hitbox);

    activeHitboxes.push(hitbox);
};


export const updateActiveHitboxes = (app: Application, ticker: Ticker) => {
    for (let i = activeHitboxes.length - 1; i >= 0; i--) {
        const hitbox = activeHitboxes[i];

        if (hitbox.lifetime !== undefined) {
            hitbox.lifetime -= ticker.deltaTime;
        }

        for (const enemy of enemies) {
            if (hitbox.enemiesHit && hitbox.damage !== undefined) {
                if (hitbox.enemiesHit.includes(enemy)) {
                    continue;
                }
                if (enemy.damageCooldown <= 0 && checkCollision(hitbox, enemy.hitbox)) {
                    enemy.health -= hitbox.damage;
                    enemy.damageCooldown = ENEMY_GENERAL_HIT_COOLDOWN;
                    hitbox.enemiesHit.push(enemy as Enemy);
                }
            }
        }

        if (hitbox.lifetime !== undefined && hitbox.lifetime <= 0) {
            if (hitbox.visual) {
                app.stage.removeChild(hitbox.visual);
                hitbox.visual.destroy();
            }
            if (hitbox.parent) {
                app.stage.removeChild(hitbox);
            }
            hitbox.destroy();
            activeHitboxes.splice(i, 1);
        }
    }
};

// --- Аура ---
export const updateAuraDamage = (playerStats: PlayerStats) => {
    if (!aura) {
        return;
    }

    if (playerStats.auraDamage === 0) {
        aura.visible = false;
        return;
    }

    aura.visible = true;
    (aura as Aura).damage = playerStats.auraDamage;

    for (const enemy of enemies) {
        if (enemy.damageCooldown <= 0 && checkCollision(aura, enemy.hitbox)) {
            enemy.health -= (aura as Aura).damage;
            enemy.damageCooldown = ENEMY_GENERAL_HIT_COOLDOWN;
        }
    }
};