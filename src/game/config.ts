import { PlayerStats } from './../types/types';

export const initialPlayerStats: PlayerStats = {
    speed: 3.2,
    health: 28,
    maxHealth: 28,
    damageCooldown: 0,
    playerFacing: 'left' as 'left' | 'right',

    auraDamage: 0,
    auraSize: 70,

    attackLevel: 1,
    attackDamage: 4,
    attackCooldown: 60,
    attackTimer: 0,
    attackHitboxWidth: 50,
    attackHitboxHeight: 70,

    pickupRadiusBase: 80,
    pickupRadiusBonus: 0,
    pickupBonusTimerMs: 0,
};

export const PLAYER_HITBOX_SIZE = 30;
export const ENEMY_HITBOX_SIZE = 25;
export const PLAYER_IFRAMES = 75;

export const ENEMY_GENERAL_HIT_COOLDOWN = 12;

// Enemy attack telegraph times (in frames at 60 FPS)
export const ENEMY_ATTACK_CHARGE_TIME_NORMAL = 18; // was 30
export const ENEMY_ATTACK_CHARGE_TIME_BOSS = 24;   // bosses wind-up a bit longer
export const GEM_XP_VALUE = 8;
export const BOSS_GEM_XP_VALUE = 120;
export const HEART_HEAL_AMOUNT = 3;
export const HEART_DROP_CHANCE = 0.08;
export const TIME_BETWEEN_WAVES_MS = 4000;

// --- Pickup & Magnet ---//
export const MAGNET_DROP_CHANCE = 0.2;
export const MAGNET_BONUS_RADIUS = 260;
export const MAGNET_DURATION_MS = 10000;

// --- XP/Gem Attraction ---
export const GEM_ATTRACT_SPEED = 6;
export const GEM_PICKUP_DISTANCE = 24;

// --- Смужки HP ---
export const ENEMY_HP_BAR_WIDTH = 100;
export const ENEMY_HP_BAR_HEIGHT = 15;
export const BOSS_HP_BAR_WIDTH = 75;
export const BOSS_HP_BAR_HEIGHT = 7;

// --- Balance guardrails ---
export const ATTACK_COOLDOWN_FLOOR = 24;
export const AURA_SIZE_SOFT_CAP = 130;
export const SPEED_SOFT_CAP = 4.6;
export const MAX_HEALTH_BONUS_CAP = 12;
 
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

export const BARREL_MIN_DISTANCE = 550; // minimal distance between barrels (center-to-center)
export const BARREL_SCATTER_JITTER = 90; // random offset applied to grid positions
export const BARREL_SPAWN_EXCLUSION_RADIUS = 260; // radius around player spawn to keep empty

