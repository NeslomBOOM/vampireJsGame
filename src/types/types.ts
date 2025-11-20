import {Sprite, Graphics, AnimatedSprite} from 'pixi.js';

export interface Player extends AnimatedSprite {
    vx: number;
    vy: number;
    hitbox: Hitbox;
}

export interface Enemy extends Sprite {
    speed: number;
    health: number;
    damageCooldown: number;
    isChargingAttack: boolean;
    chargeTimer: number;
    hitbox: Hitbox;
    isBoss?: boolean;

    enemyType?: 'normal' | 'bat' | 'boss';

    maxHealth: number;
    healthBarBg: Graphics;
    healthBarFg: Graphics;
}

// Destructible environment object (e.g., barrels/crates)
export interface Destructible extends Sprite {
    kind: 'barrel' | 'crate';
    maxHealth: number;
    health: number;
    hitbox: Hitbox;
    isExplosive?: boolean;
}

export interface ExperienceGem extends Sprite { xpValue: number }
export interface HealthPack extends Sprite { healAmount: number }

export interface Aura extends Sprite {
    damage: number;
}

export interface Hitbox extends Graphics {
    damage?: number;
    lifetime?: number;
    enemiesHit?: Enemy[];
    visual?: Sprite;
}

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

export type GameStatus = "LOADING" | "RUNNING" | "PAUSED" | "GAME_OVER";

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
    enemyType: 'normal' | 'bat' | 'boss';
};