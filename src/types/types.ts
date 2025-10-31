import { Sprite, Graphics } from 'pixi.js';

// --- Сутності ---
export interface Player extends Sprite {
    vx: number;
    vy: number;
    hitbox: Graphics;
}

export interface Enemy extends Sprite {
    speed: number;
    health: number;
    damageCooldown: number;
    isChargingAttack: boolean;
    chargeTimer: number;
    hitbox: Graphics;
    isBoss?: boolean;
}

export interface ExperienceGem extends Sprite { xpValue: number }
export interface HealthPack extends Sprite { healAmount: number }

export interface Hitbox extends Graphics {
    lifetime: number;
    damage: number;
    enemiesHit: Enemy[];
}

// --- Стан та Конфігурація ---
export interface PlayerStats {
    speed: number;
    health: number;
    maxHealth: number;
    damageCooldown: number;
    auraDamage: number;
    auraSize: number;
    whipLevel: number;
    whipDamage: number;
    whipCooldown: number;
    whipTimer: number;
    playerFacing: 'right' | 'left';
    whipHitboxWidth: number;
    whipHitboxHeight: number;
}

// Можливі статуси гри
export type GameStatus = "LOADING" | "RUNNING" | "PAUSED" | "GAME_OVER";

// Стан гри (тепер об'єднує все)
export interface GameState {
    playerStats: PlayerStats;
    isPaused: boolean

    // --- Поля для хвиль ---
    currentWaveIndex: number;    // Індекс поточної хвилі (0, 1, 2...)
    waveSpawnTimer: number;
    enemiesSpawnedThisWave: number;
    waveStatus: 'SPAWNING' | 'WAITING' | 'BETWEEN_WAVES';

    // Зберігаємо тут параметри поточної, згенерованої хвилі
    currentWaveConfig: WaveConfig;
}

export type WaveConfig = {
    totalEnemies: number;
    spawnIntervalMs: number;
    enemiesPerSpawn: number;
    isBossWave: boolean;
};