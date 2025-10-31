// src/game/utils.ts
import { Sprite, Graphics, Application } from 'pixi.js';
import { PlayerStats, WaveConfig } from './../types/types';
import { BASE_AURA_RADIUS } from './config';
import { aura } from './entities';

// Перевірка зіткнення
export const checkCollision = (obj1: Sprite | Graphics, obj2: Sprite | Graphics): boolean => {
    if (!obj1 || !obj2 || !obj1.visible || !obj2.visible) {
        return false;
    }
    const bounds1 = obj1.getBounds();
    const bounds2 = obj2.getBounds();
    return bounds1.x < bounds2.x + bounds2.width &&
        bounds1.x + bounds1.width > bounds2.x &&
        bounds1.y < bounds2.y + bounds2.height &&
        bounds1.y + bounds1.height > bounds2.y;
};

// Оновлення розміру аури
export const redrawAura = (playerStats: PlayerStats) => {
    if (aura) {
        const newScale = playerStats.auraSize / BASE_AURA_RADIUS;
        aura.scale.set(newScale);
    }
};

// Створення хітбоксу
export const createHitbox = (size: number, color: number = 0xFFFFFF): Graphics => {
    const hitbox = new Graphics();
    hitbox.rect(-size / 2, -size / 2, size, size)
        .fill({ color, alpha: 0 }); // alpha: 0 для невидимості
    return hitbox;
};

// Завершення гри
export const triggerGameOver = (app: Application, gameState: { isPaused: boolean }) => {
    window.dispatchEvent(new Event('game-over'));
    app.ticker.stop();
    gameState.isPaused = true;
};

// Оновлення здоров'я гравця (для UI)
export const dispatchPlayerHealthUpdate = (playerStats: PlayerStats) => {
    window.dispatchEvent(new CustomEvent('player-hit', {
        detail: {
            health: {
                current: playerStats.health,
                max: playerStats.maxHealth
            }
        }
    }));
};

export const generateWaveConfig = (waveIndex: number): WaveConfig => {
    const waveNum = waveIndex + 1; // (Починаємо з хвилі 1)

    // Кожні 5 хвиль - це хвиля босів
    if (waveNum % 5 === 0) {
        return {
            totalEnemies: 1 + Math.floor(waveIndex / 5), // Кількість босів збільшується
            spawnIntervalMs: 1000,
            enemiesPerSpawn: 1,
            isBossWave: true,
        };
    }

    // Звичайна хвиля
    const totalEnemies = 10 + waveIndex * 3; // +3 вороги за кожну хвилю
    const spawnIntervalMs = Math.max(200, 1000 - waveIndex * 20); // Швидкість спавну (але не швидше 200ms)
    const enemiesPerSpawn = 1 + Math.floor(waveIndex / 3); // +1 за пачку кожні 3 хвилі

    return {
        totalEnemies,
        spawnIntervalMs,
        enemiesPerSpawn,
        isBossWave: false,
    };
};