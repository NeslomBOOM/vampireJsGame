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

    // Pickup (magnet) system defaults
    pickupRadiusBase: 80, // base radius equals default aura size by coincidence
    pickupRadiusBonus: 0,
    pickupBonusTimerMs: 0,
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

// --- Pickup & Magnet ---
export const DEFAULT_PICKUP_RADIUS = 80; // used as initialPlayerStats.pickupRadiusBase
export const MAGNET_DROP_CHANCE = 0.2;   // 20% chance a destroyed barrel drops a magnet
export const MAGNET_BONUS_RADIUS = 260;  // how much to add to pickup radius when magnet is active
export const MAGNET_DURATION_MS = 10000; // 10 seconds duration

// --- Смужки HP ---
export const ENEMY_HP_BAR_WIDTH = 100;
export const ENEMY_HP_BAR_HEIGHT = 15;
export const BOSS_HP_BAR_WIDTH = 75;
export const BOSS_HP_BAR_HEIGHT = 7;

export const BAT_HITBOX_SIZE = 20; // Менший хітбокс
export const BAT_SPEED = 3.5;      // Висока швидкість
export const BAT_HEALTH = 1;

// --- World / Map Bounds ---
export const WORLD_WIDTH = 4000;    // virtual world width in pixels
export const WORLD_HEIGHT = 3000;   // virtual world height in pixels
export const BORDER_INSET = 80;     // how far inside the bounds to place barrels/border
export const SHOW_BOUNDS_DEBUG = false; // set true to draw a thin rectangle for debugging

// --- Destructible Barrels ---
export const BARREL_HEALTH = 8;
export const BARREL_SCALE = 0.22;
export const BARREL_HITBOX_W = 80;
export const BARREL_HITBOX_H = 80;
export const BARREL_DROP_CHANCE = 0.35;
export const BARREL_IS_EXPLOSIVE = false;
export const BARREL_EXPLOSION_DAMAGE = 10;
export const BARREL_EXPLOSION_RADIUS = 140;
export const BARREL_BORDER_SPACING = 350; // distance between barrels along borders

// Scatter placement tuning (barrels across the whole map)
export const BARREL_MIN_DISTANCE = 550; // minimal distance between barrels (center-to-center)
export const BARREL_SCATTER_JITTER = 90; // random offset applied to grid positions
export const BARREL_SPAWN_EXCLUSION_RADIUS = 260; // radius around player spawn to keep empty

