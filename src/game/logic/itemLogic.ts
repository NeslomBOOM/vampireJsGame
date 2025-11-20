// src/game/logic/itemLogic.ts
import { Application } from 'pixi.js';
import { Player, PlayerStats, MagnetPickup } from '../../types/types';
import { gems, healthPacks, magnets } from '../entities';
import { dispatchPlayerHealthUpdate } from '../utils';
import { MAGNET_BONUS_RADIUS, MAGNET_DURATION_MS, GEM_ATTRACT_SPEED, GEM_PICKUP_DISTANCE } from '../config';

const getEffectivePickupRadius = (stats: PlayerStats) => stats.pickupRadiusBase + (stats.pickupRadiusBonus || 0);

const withinPickup = (player: Player, x: number, y: number, stats: PlayerStats) => {
    const r = getEffectivePickupRadius(stats);
    const dx = x - player.x;
    const dy = y - player.y;
    return (dx * dx + dy * dy) <= r * r;
};

// --- Геми (досвід) ---
export const updateGems = (app: Application, player: Player, playerStats: PlayerStats) => {
    for (let i = gems.length - 1; i >= 0; i--) {
        const gem = gems[i];

        // Відстань до гравця
        const dx = player.x - gem.x;
        const dy = player.y - gem.y;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq);

        // Якщо дуже близько — підібрати
        if (dist <= GEM_PICKUP_DISTANCE) {
            const event = new CustomEvent('xp-gained', { detail: { amount: gem.xpValue } });
            window.dispatchEvent(event);

            app.stage.removeChild(gem);
            gem.destroy();
            gems.splice(i, 1);
            continue;
        }

        // Якщо в зоні підбору — притягуємо гему до гравця
        if (withinPickup(player, gem.x, gem.y, playerStats)) {
            if (dist > 0) {
                const vx = (dx / dist) * GEM_ATTRACT_SPEED;
                const vy = (dy / dist) * GEM_ATTRACT_SPEED;
                gem.x += vx;
                gem.y += vy;
            }
        }
    }
};

// --- Серця (здоров'я) ---
export const updateHealthPacks = (app: Application, player: Player, playerStats: PlayerStats) => {
    for (let i = healthPacks.length - 1; i >= 0; i--) {
        const heart = healthPacks[i];
        if (withinPickup(player, heart.x, heart.y, playerStats)) {
            playerStats.health = Math.min(
                playerStats.maxHealth,
                playerStats.health + heart.healAmount
            );

            dispatchPlayerHealthUpdate(playerStats);

            app.stage.removeChild(heart);
            heart.destroy();
            healthPacks.splice(i, 1);
        }
    }
};

// --- Магніти ---
export const updateMagnets = (app: Application, player: Player, playerStats: PlayerStats, deltaMs: number) => {
    for (let i = magnets.length - 1; i >= 0; i--) {
        const magnet = magnets[i] as unknown as MagnetPickup;
        if (withinPickup(player, magnet.x, magnet.y, playerStats)) {
            // Apply/refresh bonus
            playerStats.pickupRadiusBonus = Math.max(playerStats.pickupRadiusBonus, magnet.bonus ?? MAGNET_BONUS_RADIUS);
            playerStats.pickupBonusTimerMs = Math.max(playerStats.pickupBonusTimerMs, magnet.durationMs ?? MAGNET_DURATION_MS);

            app.stage.removeChild(magnet as any);
            (magnet as any).destroy?.();
            magnets.splice(i, 1);
        }
    }

    // Tick down bonus timer
    if (playerStats.pickupBonusTimerMs > 0) {
        playerStats.pickupBonusTimerMs -= deltaMs;
        if (playerStats.pickupBonusTimerMs <= 0) {
            playerStats.pickupBonusTimerMs = 0;
            playerStats.pickupRadiusBonus = 0;
        }
    }
};