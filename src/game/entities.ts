import { Enemy, ExperienceGem, HealthPack, Hitbox, Destructible, MagnetPickup } from './../types/types';
import { Sprite, Application } from 'pixi.js';

export const enemies: Enemy[] = [];
export const gems: ExperienceGem[] = [];
export const healthPacks: HealthPack[] = [];
export const magnets: MagnetPickup[] = [];
export const activeHitboxes: Hitbox[] = [];
export const destructibles: Destructible[] = [];
export let aura: Sprite | null = null;

export const setAura = (newAura: Sprite | null) => {
    aura = newAura;
};

export const clearAllEntities = (app: Application) => {
    const allEntities = [...enemies, ...gems, ...healthPacks, ...magnets, ...activeHitboxes, ...destructibles];

    for (const entity of allEntities) {
        if (entity.parent) {
            app.stage.removeChild(entity);
        }
        if ((entity as Enemy).hitbox && (entity as Enemy).hitbox.parent) {
            app.stage.removeChild((entity as Enemy).hitbox);
            (entity as Enemy).hitbox.destroy();
        }
        entity.destroy();
    }

    if (aura && aura.parent) {
        app.stage.removeChild(aura);
        aura.destroy();
    }

    enemies.length = 0;
    gems.length = 0;
    healthPacks.length = 0;
    magnets.length = 0;
    activeHitboxes.length = 0;
    destructibles.length = 0;
    aura = null;
};