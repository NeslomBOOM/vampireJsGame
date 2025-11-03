import { Ticker } from 'pixi.js';
import { Player, PlayerStats } from '../../types/types';
import { keyboardState } from '../input';
import { aura } from '../entities';

export const updatePlayer = (player: Player, playerStats: PlayerStats, ticker: Ticker) => {
    // --- Рух ---
    player.vx = 0;
    player.vy = 0;
    let movingHorizontally = 0;
    let isMoving = false;

    if (keyboardState['KeyW'] || keyboardState['ArrowUp']) {
        player.vy = -playerStats.speed;
        isMoving = true;
    }
    if (keyboardState['KeyS'] || keyboardState['ArrowDown']) {
        player.vy = playerStats.speed;
        isMoving = true;
    }
    if (keyboardState['KeyA'] || keyboardState['ArrowLeft']) {
        player.vx = -playerStats.speed;
        movingHorizontally = -1;
        isMoving = true;
    }
    if (keyboardState['KeyD'] || keyboardState['ArrowRight']) {
        player.vx = playerStats.speed;
        movingHorizontally = 1;
        isMoving = true;
    }

    // Нормалізація діагонального руху
    if (player.vx !== 0 && player.vy !== 0) {
        player.vx *= 0.7071;
        player.vy *= 0.7071;
    }

    player.x += player.vx * ticker.deltaTime;
    player.y += player.vy * ticker.deltaTime;

    if (isMoving) {
        if (!player.playing) {
            player.play();
        }
    } else {
        if (player.playing) {
            player.stop();
        }
    }

    // --- Оновлення позицій ---
    if (player.hitbox) {
        player.hitbox.x = player.x;
        player.hitbox.y = player.y;
    }
    if (aura) {
        aura.x = player.x;
        aura.y = player.y;

        aura.rotation += 0.01 * ticker.deltaTime;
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
        player.alpha = player.alpha = (Math.floor(playerStats.damageCooldown / 4) % 2 === 0) ? 0.5 : 1.0
    } else {
        player.tint = 0xFFFFFF;
        player.alpha = 1.0;
    }
};