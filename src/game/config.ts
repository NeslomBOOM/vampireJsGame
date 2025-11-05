import { PlayerStats } from './../types/types';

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

export const PLAYER_HITBOX_SIZE = 30;
export const ENEMY_HITBOX_SIZE = 25;
export const PLAYER_IFRAMES = 90;

export const ENEMY_GENERAL_HIT_COOLDOWN = 10;

export const ENEMY_ATTACK_CHARGE_TIME = 1;
export const GEM_XP_VALUE = 10;
export const BOSS_GEM_XP_VALUE = 100;
export const HEART_HEAL_AMOUNT = 2;
export const HEART_DROP_CHANCE = 0.05;
export const TIME_BETWEEN_WAVES_MS = 5000;

// --- Смужки HP ---
export const ENEMY_HP_BAR_WIDTH = 100;
export const ENEMY_HP_BAR_HEIGHT = 15;
export const BOSS_HP_BAR_WIDTH = 75;
export const BOSS_HP_BAR_HEIGHT = 7;

export const BAT_HITBOX_SIZE = 20; // Менший хітбокс
export const BAT_SPEED = 3.5;      // Висока швидкість
export const BAT_HEALTH = 1;

