import {Sprite, Graphics, AnimatedSprite} from 'pixi.js';

// --- Сутності ---
export interface Player extends AnimatedSprite {
    vx: number;
    vy: number;
    hitbox: Hitbox; // Використовуємо наш новий тип Hitbox
}

export interface Enemy extends Sprite {
    speed: number;
    health: number;
    damageCooldown: number;
    isChargingAttack: boolean;
    chargeTimer: number;
    hitbox: Hitbox; // Також використовуємо Hitbox
    isBoss?: boolean;

    maxHealth: number;
    healthBarBg: Graphics; // Фон (червоний)
    healthBarFg: Graphics;
}

export interface ExperienceGem extends Sprite { xpValue: number }
export interface HealthPack extends Sprite { healAmount: number }

// --- Аура ---
export interface Aura extends Sprite {
    damage: number;
}

// --- Хітбокси ---
export interface Hitbox extends Graphics {
    damage?: number;       // Шкода (опціонально)
    lifetime?: number;     // Час життя (опціонально)
    enemiesHit?: Enemy[];  // Кого вже вдарили (опціонально)
    visual?: Sprite;       // Візуальний ефект (опціонально)
}

// --- Стан та Конфігурація ---
export interface PlayerStats {
    speed: number;
    health: number;
    maxHealth: number;
    damageCooldown: number;
    auraDamage: number;
    auraSize: number;
    playerFacing: 'right' | 'left';
    attackLevel: number;
    attackDamage: number;
    attackCooldown: number;
    attackTimer: number;
    attackHitboxWidth: number;
    attackHitboxHeight: number;
}

// Можливі статуси гри
export type GameStatus = "LOADING" | "RUNNING" | "PAUSED" | "GAME_OVER";

// Стан гри (тепер об'єднує все)
export interface GameState {
    playerStats: PlayerStats;
    isPaused: boolean;
    currentWaveIndex: number;
    waveSpawnTimer: number;
    enemiesSpawnedThisWave: number;
    waveStatus: 'SPAWNING' | 'WAITING' | 'BETWEEN_Waves';
    currentWaveConfig: WaveConfig;
}

export type WaveConfig = {
    totalEnemies: number;
    spawnIntervalMs: number;
    enemiesPerSpawn: number;
    isBossWave: boolean;
};