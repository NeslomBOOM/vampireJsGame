import { Ticker } from 'pixi.js';
import { Player, PlayerStats } from '../../types/types';
import { keyboardState } from '../input';
import { aura } from '../entities';

export const updatePlayer = (player: Player, playerStats: PlayerStats, ticker: Ticker) => {
    // --- Рух ---
    player.vx = 0;
    player.vy = 0;
    let movingHorizontally = 0;

    if (keyboardState['KeyW'] || keyboardState['ArrowUp']) player.vy = -playerStats.speed;
    if (keyboardState['KeyS'] || keyboardState['ArrowDown']) player.vy = playerStats.speed;
    if (keyboardState['KeyA'] || keyboardState['ArrowLeft']) {
        player.vx = -playerStats.speed;
        movingHorizontally = -1;
    }
    if (keyboardState['KeyD'] || keyboardState['ArrowRight']) {
        player.vx = playerStats.speed;
        movingHorizontally = 1;
    }

    // Нормалізація діагонального руху
    if (player.vx !== 0 && player.vy !== 0) {
        player.vx *= 0.7071;
        player.vy *= 0.7071;
    }

    player.x += player.vx * ticker.deltaTime;
    player.y += player.vy * ticker.deltaTime;

    // --- Оновлення позицій ---
    if (player.hitbox) {
        player.hitbox.x = player.x;
        player.hitbox.y = player.y;
    }
    if (aura) {
        aura.x = player.x;
        aura.y = player.y;

        aura.angle += 3 * ticker.deltaTime;
        //aura.rotation += 0.05 * ticker.deltaTime;
    }

    // --- Напрямок погляду ---
    if (movingHorizontally === -1) {
        player.scale.x = -Math.abs(player.scale.y); // Повертаємо вліво
        playerStats.playerFacing = 'left';
    } else if (movingHorizontally === 1) {
        player.scale.x = Math.abs(player.scale.y); // Повертаємо вправо
        playerStats.playerFacing = 'right';
    }

    // --- Невразливість (I-frames) ---
    if (playerStats.damageCooldown > 0) {
        playerStats.damageCooldown -= ticker.deltaTime;
        player.tint = 0xFF0000;
        player.visible = Math.floor(playerStats.damageCooldown / 4) % 2 === 0;
    } else {
        player.tint = 0xFFFFFF;
        player.visible = true;
    }
};