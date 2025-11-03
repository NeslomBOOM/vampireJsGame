import { Ticker, Application, Sprite } from 'pixi.js';
// Імпортуємо 'Hitbox' та 'Aura'
import type { Player, PlayerStats, Hitbox, Enemy, Aura } from '../../types/types';
import { activeHitboxes, enemies, aura } from '../entities';
import { checkCollision, createHitbox } from '../utils';
import { ENEMY_AURA_COOLDOWN } from '../config';

const updateBasicAttack = (app: Application, player: Player, playerStats: PlayerStats, ticker: Ticker) => {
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

    const hitbox = createHitbox(
        playerStats.attackHitboxWidth,
        playerStats.attackHitboxHeight,
        0x00CCFF
    ) as Hitbox;


    const offsetX = (playerStats.attackHitboxWidth / 2) + 40;

    if (player.scale.x > 0) {
        attackVisual.x = player.x - offsetX;
        attackVisual.scale.x = -Math.abs(attackVisual.scale.x);
        attackVisual.rotation = Math.PI - 0.6;
    } else {

        attackVisual.x = player.x + offsetX;
        attackVisual.scale.x = Math.abs(attackVisual.scale.x);
        attackVisual.rotation = Math.PI + 0.6;
    }

    attackVisual.y = player.y;

    hitbox.x = attackVisual.x;
    hitbox.y = attackVisual.y;

    hitbox.damage = playerStats.attackDamage;
    hitbox.lifetime = 15;
    hitbox.enemiesHit = [];
    hitbox.visual = attackVisual;

    app.stage.addChild(attackVisual);
    // Додаємо невидимий хітбокс на сцену, щоб 'checkCollision' працював
    app.stage.addChild(hitbox);

    activeHitboxes.push(hitbox);
};
export default updateBasicAttack


// --- Обробка активних хітбоксів ---
export const updateActiveHitboxes = (app: Application, ticker: Ticker) => {
    for (let i = activeHitboxes.length - 1; i >= 0; i--) {
        const hitbox = activeHitboxes[i];

        if (hitbox.lifetime !== undefined) {
            hitbox.lifetime -= ticker.deltaTime;
        }

        // Перевірка зіткнень
        for (const enemy of enemies) {
            if (hitbox.enemiesHit && hitbox.damage !== undefined) {
                if (hitbox.enemiesHit.includes(enemy)) {
                    continue;
                }
                if (enemy.damageCooldown <= 0 && checkCollision(hitbox, enemy.hitbox)) {
                    enemy.health -= hitbox.damage;
                    enemy.damageCooldown = 20;
                    enemy.tint = 0xFF0000;
                    hitbox.enemiesHit.push(enemy as Enemy);
                }
            }
        }

        // Видалення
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
    // Спочатку перевіряємо, чи існує аура
    if (!aura) {
        return;
    }

    // Якщо шкода аури 0 (на старті), ховаємо її
    if (playerStats.auraDamage === 0) {
        aura.visible = false;
        return;
    }

    // Якщо шкода > 0, показуємо ауру і оновлюємо логіку
    aura.visible = true;
    (aura as Aura).damage = playerStats.auraDamage;

    for (const enemy of enemies) {
        if (enemy.damageCooldown <= 0 && checkCollision(aura, enemy.hitbox)) {
            enemy.health -= (aura as Aura).damage;
            enemy.damageCooldown = ENEMY_AURA_COOLDOWN;
            enemy.tint = 0xFF0000;
        }
    }
};