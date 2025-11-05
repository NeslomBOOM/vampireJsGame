import { Sprite, Graphics, Application } from 'pixi.js';
import type { PlayerStats, GameState, WaveConfig } from './../types/types';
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

// Оновлення розміру аури (Виправлено)
export const redrawAura = (playerStats: PlayerStats) => {
    if (aura) {
        const diameter = playerStats.auraSize * 2;
        aura.width = diameter;
        aura.height = diameter;
    }
};

// Створення хітбоксу (Виправлено: приймає width і height)
export const createHitbox = (width: number, height: number, color: number = 0xFFFFFF): Graphics => {
    const hitbox = new Graphics();
    hitbox.rect(-width / 2, -height / 2, width, height)
        .fill({ color, alpha: 0 }); // alpha: 0 для невидимості
    return hitbox;
};

// Завершення гри
export const triggerGameOver = (app: Application, gameState: GameState) => {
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

// Генератор хвиль (без змін)
export const generateWaveConfig = (waveIndex: number): WaveConfig => {
    const waveNum = waveIndex + 1; // (Починаємо з хвилі 1)

    // Хвиля босів (кожні 5 хвиль)
    if (waveNum % 5 === 0) {
        return {
            totalEnemies: 1 + Math.floor(waveIndex / 5),
            spawnIntervalMs: 800,
            enemiesPerSpawn: 1,
            isBossWave: true,
            enemyType: 'boss',
        };
    }

    if (waveNum % 3 === 0) {
        return {
            totalEnemies: 15 + waveIndex * 2,
            spawnIntervalMs: 300,
            enemiesPerSpawn: 3,
            isBossWave: false,
            enemyType: 'bat',
        };
    }

    const totalEnemies = 10 + waveIndex * 3;
    const spawnIntervalMs = Math.max(200, 1000 - waveIndex * 20);
    const enemiesPerSpawn = 1 + Math.floor(waveIndex / 3);

    return {
        totalEnemies,
        spawnIntervalMs,
        enemiesPerSpawn,
        isBossWave: false,
        enemyType: 'normal',
    };
};