// src/game/logic/itemLogic.ts
import { Application } from 'pixi.js';
import { Player, PlayerStats } from '../../types/types';
import { gems, healthPacks } from '../entities';
import { checkCollision, dispatchPlayerHealthUpdate } from '../utils';

// --- Геми (досвід) ---
export const updateGems = (app: Application, player: Player) => {
    for (let i = gems.length - 1; i >= 0; i--) {
        const gem = gems[i];
        if (checkCollision(player.hitbox, gem)) {
            const event = new CustomEvent('xp-gained', { detail: { amount: gem.xpValue } });
            window.dispatchEvent(event);

            app.stage.removeChild(gem);
            gem.destroy();
            gems.splice(i, 1);
        }
    }
};

// --- Серця (здоров'я) ---
export const updateHealthPacks = (app: Application, player: Player, playerStats: PlayerStats) => {
    for (let i = healthPacks.length - 1; i >= 0; i--) {
        const heart = healthPacks[i];
        if (checkCollision(player.hitbox, heart)) {

            // Лікуємо, але не більше maxHealth
            playerStats.health = Math.min(
                playerStats.maxHealth,
                playerStats.health + heart.healAmount
            );

            dispatchPlayerHealthUpdate(playerStats); // Оновлюємо UI

            app.stage.removeChild(heart);
            heart.destroy();
            healthPacks.splice(i, 1);
        }
    }
};