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
    spawnTimer: number;
    isPaused: boolean
    bossSpawnTimer: number;
}