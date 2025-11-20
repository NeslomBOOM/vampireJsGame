import { Application, Graphics, Sprite } from 'pixi.js';
import { createHitbox, checkCollision } from '../utils';
import { destructibles, enemies, activeHitboxes, aura, gems, healthPacks, magnets } from '../entities';
import type { Destructible, Hitbox, Enemy, ExperienceGem, HealthPack, MagnetPickup } from '../../types/types';
import {
  BARREL_HEALTH,
  BARREL_SCALE,
  BARREL_HITBOX_W,
  BARREL_HITBOX_H,
  BARREL_IS_EXPLOSIVE,
  BARREL_EXPLOSION_DAMAGE,
  BARREL_EXPLOSION_RADIUS,
  BARREL_DROP_CHANCE,
  GEM_XP_VALUE,
  HEART_HEAL_AMOUNT,
  BARREL_MIN_DISTANCE,
  BARREL_SCATTER_JITTER,
  BARREL_SPAWN_EXCLUSION_RADIUS,
  MAGNET_DROP_CHANCE,
  MAGNET_BONUS_RADIUS,
  MAGNET_DURATION_MS,
} from '../config';

export const spawnBarrel = (app: Application, x: number, y: number) => {
  const barrel = Sprite.from('barrel') as Destructible;
  barrel.kind = 'barrel';
  barrel.anchor.set(0.3);
  barrel.scale.set(BARREL_SCALE);
  barrel.maxHealth = BARREL_HEALTH;
  barrel.health = BARREL_HEALTH;
  barrel.isExplosive = BARREL_IS_EXPLOSIVE;

  const hb = createHitbox(BARREL_HITBOX_W, BARREL_HITBOX_H, 0x00ff00) as Hitbox;
  hb.x = x;
  hb.y = y;

  barrel.hitbox = hb;
  barrel.x = x;
  barrel.y = y;

  destructibles.push(barrel);
  app.stage.addChild(hb);
  app.stage.addChild(barrel);
};

// Place barrels along the world bounds edges with given spacing and inset
export const placeBoundaryBarrels = (
  app: Application,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  spacing: number,
  inset: number
) => {
  const left = bounds.minX + inset;
  const right = bounds.maxX - inset;
  const top = bounds.minY + inset;
  const bottom = bounds.maxY - inset;

  const key = (x: number, y: number) => `${Math.round(x)}:${Math.round(y)}`;
  const placed = new Set<string>();

  for (let x = left; x <= right; x += spacing) {
    const positions = [
      { x, y: top },
      { x, y: bottom },
    ];
    for (const p of positions) {
      const k = key(p.x, p.y);
      if (placed.has(k)) continue;
      spawnBarrel(app, p.x, p.y);
      placed.add(k);
    }
  }

  for (let y = top; y <= bottom; y += spacing) {
    const positions = [
      { x: left, y },
      { x: right, y },
    ];
    for (const p of positions) {
      const k = key(p.x, p.y);
      if (placed.has(k)) continue;
      spawnBarrel(app, p.x, p.y);
      placed.add(k);
    }
  }
};

export const placeScatterBarrels = (
  app: Application,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  minDistance: number = BARREL_MIN_DISTANCE,
  jitter: number = BARREL_SCATTER_JITTER,
  inset: number = 0,
  exclusionCenter?: { x: number; y: number },
  exclusionRadius: number = BARREL_SPAWN_EXCLUSION_RADIUS
) => {
  const left = bounds.minX + inset;
  const right = bounds.maxX - inset;
  const top = bounds.minY + inset;
  const bottom = bounds.maxY - inset;

  const minDistSq = minDistance * minDistance;
  const exclRadSq = exclusionRadius * exclusionRadius;

  for (let y = top; y <= bottom; y += minDistance) {
    for (let x = left; x <= right; x += minDistance) {
      let jx = x + (Math.random() * 2 - 1) * jitter;
      let jy = y + (Math.random() * 2 - 1) * jitter;

      // Clamp to inner bounds
      if (jx < left) jx = left;
      if (jx > right) jx = right;
      if (jy < top) jy = top;
      if (jy > bottom) jy = bottom;

      // Exclude near the provided center (player spawn), if any
      if (exclusionCenter) {
        const dx = jx - exclusionCenter.x;
        const dy = jy - exclusionCenter.y;
        if (dx * dx + dy * dy < exclRadSq) continue;
      }

      // Keep far from already placed destructibles
      let ok = true;
      for (const d of destructibles) {
        const dx = jx - d.x;
        const dy = jy - d.y;
        if (dx * dx + dy * dy < minDistSq) { ok = false; break; }
      }
      if (!ok) continue;

      spawnBarrel(app, jx, jy);
    }
  }
};

export const updateDestructibles = (app: Application, delta: number) => {
  for (let i = destructibles.length - 1; i >= 0; i--) {
    const d = destructibles[i];

    // Damage from player's active hitboxes
    for (const hb of activeHitboxes) {
      if (!hb.visible) continue;
      if (checkCollision(d.hitbox, hb)) {
        const dmg = hb.damage ?? 1;
        d.health -= dmg;
        // Mark as hit to avoid repeated hits in a single frame
        hb.enemiesHit = hb.enemiesHit ?? [];
        if (!hb.enemiesHit.includes((d as unknown) as Enemy)) {
          hb.enemiesHit.push((d as unknown) as Enemy);
        }
      }
    }

    // Aura damage over time
    if (aura && aura.visible && checkCollision(d.hitbox, (aura as unknown) as Graphics)) {
      // If you have playerStats.auraDamage accessible here, use it. As a simple DoT:
      d.health -= 0.2 * delta;
    }

    // Death / destruction
    if (d.health <= 0) {
      if (d.isExplosive) {
        explodeBarrel(d);
      }

      handleBarrelDrop(app, d.x, d.y);

      if (d.hitbox.parent) app.stage.removeChild(d.hitbox);
      d.hitbox.destroy();
      if (d.parent) app.stage.removeChild(d);
      d.destroy();
      destructibles.splice(i, 1);
      continue;
    }

    // Keep hitbox in sync
    d.hitbox.x = d.x;
    d.hitbox.y = d.y;
  }
};

const explodeBarrel = (d: Destructible) => {
  for (const e of enemies) {
    const dist = Math.hypot(e.x - d.x, e.y - d.y);
    if (dist <= BARREL_EXPLOSION_RADIUS) {
      e.health -= BARREL_EXPLOSION_DAMAGE;
    }
  }
  // Optional: add explosion visual effect particles/sprite
};

const handleBarrelDrop = (app: Application, x: number, y: number) => {
  if (Math.random() >= BARREL_DROP_CHANCE) return;

  // First, try to drop a magnet with its own chance
  if (Math.random() < MAGNET_DROP_CHANCE) {
    const magnet = Sprite.from('magnet') as unknown as MagnetPickup;
    (magnet as Sprite).anchor?.set?.(0.5);
    (magnet as Sprite).x = x;
    (magnet as Sprite).y = y;
    (magnet as Sprite).scale?.set?.(0.2);
    magnet.bonus = MAGNET_BONUS_RADIUS;
    magnet.durationMs = MAGNET_DURATION_MS;
    magnets.push(magnet as unknown as MagnetPickup);
    app.stage.addChild(magnet as unknown as Sprite);
    return;
  }

  // Otherwise, drop heart or gem
  if (Math.random() < 0.5) {
    // Drop a heart (health pack)
    const pack = Sprite.from('heart') as unknown as HealthPack;
    (pack as Sprite).anchor?.set?.(0.1);
    (pack as Sprite).x = x;
    (pack as Sprite).y = y;
    (pack as Sprite).scale?.set?.(0.2);
    pack.healAmount = HEART_HEAL_AMOUNT;
    healthPacks.push(pack);
    app.stage.addChild(pack as unknown as Sprite);
  } else {
    // Drop a gem (experience)
    const gem = Sprite.from('gem') as unknown as ExperienceGem;
    (gem as Sprite).anchor?.set?.(0.1);
    (gem as Sprite).x = x;
    (gem as Sprite).y = y;
    (gem as Sprite).scale?.set?.(0.2);
    gem.xpValue = GEM_XP_VALUE;
    gems.push(gem);
    app.stage.addChild(gem as unknown as Sprite);
  }
};