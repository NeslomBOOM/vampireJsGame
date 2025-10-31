import { Ticker, Application, Sprite } from 'pixi.js';
import { Player, Enemy, ExperienceGem, HealthPack, GameState } from '../../types/types';
import { enemies, gems, healthPacks } from '../entities';
import { checkCollision, createHitbox, triggerGameOver, dispatchPlayerHealthUpdate, generateWaveConfig } from '../utils';
import {
    ENEMY_HITBOX_SIZE,
    PLAYER_IFRAMES,
    ENEMY_ATTACK_CHARGE_TIME,
    GEM_XP_VALUE,
    HEART_DROP_CHANCE,
    HEART_HEAL_AMOUNT,
    BOSS_GEM_XP_VALUE,
    TIME_BETWEEN_WAVES_MS,
} from '../config';

// --- Спавн ---
const spawnEnemy = (app: Application, count: number) => {
    // Запускаємо цикл, щоб створити 'count' ворогів
    for (let i = 0; i < count; i++) {
        const enemy = Sprite.from('enemy') as Enemy;
        enemy.anchor.set(0.5);
        enemy.scale.set(0.15);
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
    }
};

// --- Спавн Боса ---
// !!! ДОДАНО: функція spawnBoss (вона була відсутня у вашому коді) !!!
// !!! ВИПРАВЛЕНО: 'count' додано як параметр !!!
const spawnBoss = (app: Application, count: number) => {
    for (let i = 0; i < count; i++) {
        const boss = Sprite.from('boss') as Enemy;
        boss.anchor.set(0.5);

        boss.scale.set(0.3);
        boss.speed = 1.5;
        boss.health = 50;
        boss.isBoss = true; // Важливо для дропу гема

        boss.damageCooldown = 0;
        boss.isChargingAttack = false;
        boss.chargeTimer = 0;

        boss.hitbox = createHitbox(ENEMY_HITBOX_SIZE * 3, 0xFF0000);

        // Логіка спавну
        const side = Math.floor(Math.random() * 4);
        const screen = app.screen;
        switch (side) {
            case 0: boss.x = Math.random() * screen.width; boss.y = -boss.height / 2 - 10; break;
            case 1: boss.x = screen.width + boss.width / 2 + 10; boss.y = Math.random() * screen.height; break;
            case 2: boss.x = Math.random() * screen.width; boss.y = screen.height + boss.height / 2 + 10; break;
            case 3: boss.x = -boss.width / 2 - 10; boss.y = Math.random() * screen.height; break;
        }

        boss.hitbox.x = boss.x;
        boss.hitbox.y = boss.y;

        enemies.push(boss);
        app.stage.addChild(boss.hitbox);
        app.stage.addChild(boss);
    }
};


// --- Оновлення (рух, атака, смерть) ---
export const updateEnemies = (app: Application, player: Player, gameState: GameState, ticker: Ticker) => {
    const { playerStats } = gameState;

    // --- ЛОГІКА ХВИЛЬ ---
    const waveConfig = gameState.currentWaveConfig;
    if (!waveConfig) return; // (Просто захист)

    // --- СТАН 1: ІДЕ СПАВН ВОРОГІВ ---
    if (gameState.waveStatus === 'SPAWNING') {
        gameState.waveSpawnTimer += ticker.deltaMS;

        if (gameState.enemiesSpawnedThisWave < waveConfig.totalEnemies) {
            if (gameState.waveSpawnTimer >= waveConfig.spawnIntervalMs) {
                gameState.waveSpawnTimer = 0;
                const enemiesToSpawn = waveConfig.enemiesPerSpawn;

                if (waveConfig.isBossWave) {
                    spawnBoss(app, enemiesToSpawn); // Тепер це працюватиме
                } else {
                    spawnEnemy(app, enemiesToSpawn); // Тепер це працюватиме
                }
                gameState.enemiesSpawnedThisWave += enemiesToSpawn;
            }
        } else {
            // Всі заспавнені, чекаємо зачистки
            gameState.waveStatus = 'WAITING';
        }
    }

    // --- СТАН 2: ОЧІКУВАННЯ КІНЦЯ ХВИЛІ ---
    else if (gameState.waveStatus === 'WAITING') {
        if (enemies.length === 0) {
            // Зачищено, починаємо перерву
            gameState.waveStatus = 'BETWEEN_WAVES';
            gameState.waveSpawnTimer = 0;
        }
    }

    // --- СТАН 3: ПЕРЕРВА МІЖ ХВИЛЯМИ ---
    else if (gameState.waveStatus === 'BETWEEN_WAVES') {
        gameState.waveSpawnTimer += ticker.deltaMS;

        if (gameState.waveSpawnTimer >= TIME_BETWEEN_WAVES_MS) { // TIME_BETWEEN_WAVES_MS з config.ts
            // Починаємо наступну хвилю
            gameState.currentWaveIndex++;
            gameState.enemiesSpawnedThisWave = 0;
            gameState.waveSpawnTimer = 0;
            gameState.waveStatus = 'SPAWNING';

            // Генеруємо параметри для НОВОЇ хвилі
            gameState.currentWaveConfig = generateWaveConfig(gameState.currentWaveIndex);
        }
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
            let gemTexture = 'gem';
            let xpValue = GEM_XP_VALUE;

            if (enemy.isBoss) {
                gemTexture = 'gem_boss';
                xpValue = BOSS_GEM_XP_VALUE;
            }

            const gem = Sprite.from(gemTexture) as ExperienceGem;
            gem.anchor.set(0.5);
            gem.scale.set(0.1);
            gem.x = enemy.x;
            gem.y = enemy.y;
            gem.xpValue = xpValue;
            gems.push(gem);
            app.stage.addChild(gem);

            // Шанс на дроп серця
            if (Math.random() < HEART_DROP_CHANCE) {
                const heart = Sprite.from('heart') as HealthPack;
                heart.anchor.set(0.5);
                heart.scale.set(0.1);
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
