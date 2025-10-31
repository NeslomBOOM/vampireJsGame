import { Ticker, Application, Graphics } from 'pixi.js';
import type { Player, PlayerStats, Hitbox} from '../../types/types';
import { activeHitboxes, enemies, aura } from '../entities';
import { checkCollision } from '../utils';
import { WHIP_LIFETIME, ENEMY_AURA_COOLDOWN } from '../config';

// --- Батіг ---
export const updateWhip = (app: Application, player: Player, playerStats: PlayerStats, ticker: Ticker) => {
    if (playerStats.whipLevel <= 0) return;

    playerStats.whipTimer += ticker.deltaTime;
    if (playerStats.whipTimer >= playerStats.whipCooldown) {
        playerStats.whipTimer = 0; // Скидаємо таймер

        const whipHitbox = new Graphics() as Hitbox;
        let xPos, yPos;
        const width = playerStats.whipHitboxWidth;
        const height = playerStats.whipHitboxHeight;

        yPos = player.y - (height / 2); // Центруємо вертикально

        if (playerStats.playerFacing === 'right') {
            xPos = player.x + (player.width / 2); // Праворуч від гравця
        } else { // 'left'
            xPos = player.x - (player.width / 2) - width; // Лівіше від гравця
        }

        whipHitbox.rect(xPos, yPos, width, height)
            .fill({ color: 0xFFFFFF, alpha: 0.5 }); // Видимий для дебагу

        whipHitbox.lifetime = WHIP_LIFETIME;
        whipHitbox.damage = playerStats.whipDamage;
        whipHitbox.enemiesHit = []; // Список ворогів, яких цей удар вже вразив

        app.stage.addChild(whipHitbox);
        activeHitboxes.push(whipHitbox);
    }
};

// --- Обробка активних хітбоксів (від батога) ---
export const updateActiveHitboxes = (app: Application, ticker: Ticker) => {
    for (let i = activeHitboxes.length - 1; i >= 0; i--) {
        const hitbox = activeHitboxes[i];
        hitbox.lifetime -= ticker.deltaTime;

        if (hitbox.lifetime <= 0) {
            app.stage.removeChild(hitbox);
            hitbox.destroy();
            activeHitboxes.splice(i, 1);
        } else {
            // Перевіряємо колізію з ворогами
            for (const enemy of enemies) {
                if (!hitbox.enemiesHit.includes(enemy) && checkCollision(hitbox, enemy.hitbox)) {
                    enemy.health -= hitbox.damage;
                    hitbox.enemiesHit.push(enemy); // Додаємо, щоб не вдарити двічі
                }
            }
        }
    }
};

// --- Аура ---
export const updateAuraDamage = (playerStats: PlayerStats) => {
    if (!aura) return;

    for (const enemy of enemies) {
        if (enemy.damageCooldown <= 0 && checkCollision(aura, enemy.hitbox)) {
            enemy.health -= playerStats.auraDamage;
            enemy.damageCooldown = ENEMY_AURA_COOLDOWN; // Даємо ворогу "перепочинок" від аури
        }
    }
};

