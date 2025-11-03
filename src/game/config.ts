// src/game/config.ts
import { PlayerStats } from './../types/types';

// Початковий стан гравця
export const initialPlayerStats: PlayerStats = {
    speed: 3,
    health: 20,
    maxHealth: 20,
    damageCooldown: 0,
    playerFacing: 'left' as 'left' | 'right',

    auraDamage: 0,
    auraSize: 80,

    attackLevel: 1,
    attackDamage: 3,
    attackCooldown: 120,
    attackTimer: 0,
    attackHitboxWidth: 60,
    attackHitboxHeight: 80,
};

// Константи гри
export const PLAYER_HITBOX_SIZE = 30;
export const ENEMY_HITBOX_SIZE = 25;
export const PLAYER_IFRAMES = 90; // 1.5 секунди
export const ENEMY_AURA_COOLDOWN = 30; // 0.5 секунди
export const ENEMY_ATTACK_CHARGE_TIME = 1; // 1 кадр
export const GEM_XP_VALUE = 10;
export const BOSS_GEM_XP_VALUE = 100
export const HEART_HEAL_AMOUNT = 2;
export const HEART_DROP_CHANCE = 0.05; // 5%
export const TIME_BETWEEN_WAVES_MS = 5000;

export const ENEMY_HP_BAR_WIDTH = 100;
export const ENEMY_HP_BAR_HEIGHT = 20;
export const BOSS_HP_BAR_WIDTH = 100;
export const BOSS_HP_BAR_HEIGHT = 8;