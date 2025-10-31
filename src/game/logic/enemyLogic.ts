// src/game/logic/enemyLogic.ts
import { Ticker, Application, Sprite } from 'pixi.js';
import { Player, Enemy, ExperienceGem, HealthPack, GameState } from '../../types/types';
import { enemies, gems, healthPacks } from '../entities';
import { checkCollision, createHitbox, triggerGameOver, dispatchPlayerHealthUpdate } from '../utils';
import {
    ENEMY_SPAWN_COOLDOWN_MS,
    ENEMY_HITBOX_SIZE,
    PLAYER_IFRAMES,
    ENEMY_ATTACK_CHARGE_TIME,
    GEM_XP_VALUE,
    HEART_DROP_CHANCE,
    HEART_HEAL_AMOUNT,
    BOSS_SPAWN_INTERVAL_MS
} from '../config';

// --- Спавн ---
const spawnEnemy = (app: Application) => {
    const enemy = Sprite.from('enemy') as Enemy;
    enemy.anchor.set(0.5);
    enemy.scale.set(0.1);
    enemy.speed = 2;
    enemy.health = 3;
    enemy.damageCooldown = 0;
    enemy.isChargingAttack = false;
    enemy.chargeTimer = 0;

    enemy.hitbox = createHitbox(ENEMY_HITBOX_SIZE, 0xFF0000); // Невидимий червоний

    // Логіка спавну за межами екрану
    const side = Math.floor(Math.random() * 4);
    const screen = app.screen;
    switch (side) {
        case 0: // Згори
            enemy.x = Math.random() * screen.width;
            enemy.y = -enemy.height / 2 - 10;
            break;
        case 1: // Справа
            enemy.x = screen.width + enemy.width / 2 + 10;
            enemy.y = Math.random() * screen.height;
            break;
        case 2: // Знизу
            enemy.x = Math.random() * screen.width;
            enemy.y = screen.height + enemy.height / 2 + 10;
            break;
        case 3: // Зліва
            enemy.x = -enemy.width / 2 - 10;
            enemy.y = Math.random() * screen.height;
            break;
    }

    enemy.hitbox.x = enemy.x;
    enemy.hitbox.y = enemy.y;

    enemies.push(enemy);
    app.stage.addChild(enemy.hitbox);
    app.stage.addChild(enemy);
};

const spawnBoss = (app: Application) => {
    // Використовуємо 'boss' ассет
    const boss = Sprite.from('boss') as Enemy;
    boss.anchor.set(0.5);

    // Бос більший і сильніший
    boss.scale.set(0.3); // Більший за ворога (0.1)
    boss.speed = 1.5;      // Можливо, повільніший, але міцніший
    boss.health = 50;      // Набагато більше здоров'я

    boss.damageCooldown = 0;
    boss.isChargingAttack = false;
    boss.chargeTimer = 0;

    // Хітбокс також більший
    boss.hitbox = createHitbox(ENEMY_HITBOX_SIZE * 3, 0xFF0000);

    // Логіка спавну (та сама, що й у ворога)
    const side = Math.floor(Math.random() * 4);
    const screen = app.screen;
    switch (side) {
        case 0: // Згори
            boss.x = Math.random() * screen.width;
            boss.y = -boss.height / 2 - 10;
            break;
        case 1: // Справа
            boss.x = screen.width + boss.width / 2 + 10;
            boss.y = Math.random() * screen.height;
            break;
        case 2: // Знизу
            boss.x = Math.random() * screen.width;
            boss.y = screen.height + boss.height / 2 + 10;
            break;
        case 3: // Зліва
            boss.x = -boss.width / 2 - 10;
            boss.y = Math.random() * screen.height;
            break;
    }

    boss.hitbox.x = boss.x;
    boss.hitbox.y = boss.y;

    // Додаємо боса до того ж масиву ворогів
    // (Це найпростіший шлях, оскільки він буде використовувати ту ж логіку руху та атак)
    enemies.push(boss);
    app.stage.addChild(boss.hitbox);
    app.stage.addChild(boss);
};

// --- Оновлення (рух, атака, смерть) ---
export const updateEnemies = (app: Application, player: Player, gameState: GameState, ticker: Ticker) => {
    const { playerStats } = gameState;

    // --- Таймер спавну ---
    gameState.spawnTimer += ticker.deltaMS;
    if (gameState.spawnTimer >= ENEMY_SPAWN_COOLDOWN_MS) {
        gameState.spawnTimer = 0;
        spawnEnemy(app);
    }

    gameState.bossSpawnTimer += ticker.deltaMS;
    if (gameState.bossSpawnTimer >= BOSS_SPAWN_INTERVAL_MS) {
        gameState.bossSpawnTimer = 0;
        spawnBoss(app);
    }

    // --- Оновлення кожного ворога ---
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];

        if (enemy.damageCooldown > 0) enemy.damageCooldown -= ticker.deltaTime;

        // --- Рух до гравця ---
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 0) {
            enemy.x += (dx / distance) * enemy.speed * ticker.deltaTime;
            enemy.y += (dy / distance) * enemy.speed * ticker.deltaTime;

            if (enemy.hitbox) {
                enemy.hitbox.x = enemy.x;
                enemy.hitbox.y = enemy.y;
            }
        }

        // --- Логіка зіткнення та атаки ---
        const isTouchingPlayer = checkCollision(player.hitbox, enemy.hitbox);

        if (enemy.isChargingAttack) {
            // 1. Ворог ВЖЕ заряджає атаку
            enemy.chargeTimer -= ticker.deltaTime;

            if (!isTouchingPlayer) {
                // Гравець втік! Скасовуємо атаку.
                enemy.isChargingAttack = false;
                enemy.tint = 0xFFFFFF;
            } else if (enemy.chargeTimer <= 0) {
                // Час вийшов, і гравець все ще тут. АТАКУЄМО!
                enemy.isChargingAttack = false;
                enemy.tint = 0xFFFFFF;

                if (playerStats.damageCooldown <= 0) {
                    playerStats.health -= 1;
                    playerStats.damageCooldown = PLAYER_IFRAMES;
                    dispatchPlayerHealthUpdate(playerStats); // Оновлюємо UI

                    if (playerStats.health <= 0) {
                        triggerGameOver(app, gameState);
                        return; // Зупиняємо цикл, гра закінчена
                    }
                }
            }
        } else if (isTouchingPlayer && playerStats.damageCooldown <= 0) {
            // 2. Гравець щойно торкнувся. Починаємо зарядку.
            enemy.isChargingAttack = true;
            enemy.chargeTimer = ENEMY_ATTACK_CHARGE_TIME;
            enemy.tint = 0xFF0000; // Попередження про атаку
        }

        // --- Смерть ворога ---
        if (enemy.health <= 0) {
            const gem = Sprite.from('gem') as ExperienceGem;
            gem.anchor.set(0.5);
            gem.scale.set(0.1); // Маленький розмір
            gem.x = enemy.x;
            gem.y = enemy.y;
            gem.xpValue = GEM_XP_VALUE;
            gems.push(gem);
            app.stage.addChild(gem);

            // Шанс на дроп серця
            if (Math.random() < HEART_DROP_CHANCE) {
                const heart = Sprite.from('heart') as HealthPack;
                heart.anchor.set(0.5);
                heart.scale.set(0.1); // Маленький розмір
                heart.x = enemy.x;
                heart.y = enemy.y + 10; // Трохи нижче гема
                heart.healAmount = HEART_HEAL_AMOUNT;
                healthPacks.push(heart);
                app.stage.addChild(heart);
            }

            // Видалення ворога
            app.stage.removeChild(enemy);
            if (enemy.hitbox) {
                app.stage.removeChild(enemy.hitbox);
                enemy.hitbox.destroy();
            }
            enemy.destroy();
            enemies.splice(i, 1);
        }
    }
};