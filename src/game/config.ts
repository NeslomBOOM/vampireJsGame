// src/game/config.ts
import { PlayerStats } from './../types/types';

// Початковий стан гравця
export const initialPlayerStats: PlayerStats = {
    speed: 5,
    health: 20,
    maxHealth: 20,
    damageCooldown: 0,
    auraDamage: 1,
    auraSize: 100,
    whipLevel: 0,
    whipDamage: 5,
    whipCooldown: 180, // 3 секунди при 60 FPS
    whipTimer: 0,
    playerFacing: 'right',
    whipHitboxWidth: 150,
    whipHitboxHeight: 40,
};

// Константи гри
export const BASE_AURA_RADIUS = 250;
export const ENEMY_SPAWN_COOLDOWN_MS = 1000;
export const BOSS_SPAWN_INTERVAL_MS = 60000;
export const PLAYER_HITBOX_SIZE = 30;
export const ENEMY_HITBOX_SIZE = 25;
export const PLAYER_IFRAMES = 90; // 1.5 секунди
export const ENEMY_AURA_COOLDOWN = 30; // 0.5 секунди
export const ENEMY_ATTACK_CHARGE_TIME = 1; // 1 кадр
export const WHIP_LIFETIME = 15; // 0.25 секунди
export const GEM_XP_VALUE = 10;
export const BOSS_GEM_XP_VALUE = 100
export const HEART_HEAL_AMOUNT = 2;
export const HEART_DROP_CHANCE = 0.05; // 5%
export const TIME_BETWEEN_WAVES_MS = 5000;