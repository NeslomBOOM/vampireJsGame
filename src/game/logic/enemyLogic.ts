import { Ticker, Application, Sprite, Graphics } from 'pixi.js';
import { Player, Enemy, ExperienceGem, HealthPack, GameState, Hitbox } from '../../types/types';
import { enemies, gems, healthPacks } from '../entities';
import { checkCollision, createHitbox, triggerGameOver, dispatchPlayerHealthUpdate, generateWaveConfig } from '../utils';
import {
    ENEMY_HITBOX_SIZE,
    PLAYER_IFRAMES,
    ENEMY_ATTACK_CHARGE_TIME_NORMAL,
    ENEMY_ATTACK_CHARGE_TIME_BOSS,
    GEM_XP_VALUE,
    HEART_DROP_CHANCE,
    HEART_HEAL_AMOUNT,
    BOSS_GEM_XP_VALUE,
    TIME_BETWEEN_WAVES_MS,
    ENEMY_HP_BAR_WIDTH,
    ENEMY_HP_BAR_HEIGHT,
    BOSS_HP_BAR_WIDTH,
    BOSS_HP_BAR_HEIGHT,
    BAT_HITBOX_SIZE,
    BAT_SPEED,
    BAT_HEALTH
} from '../config';

const createHealthBar = (width: number, height: number): { bg: Graphics, fg: Graphics } => {
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill(0xff0000);
    bg.x = -width / 2;
    bg.visible = true;

    const fg = new Graphics();
    fg.rect(0, 0, width, height).fill(0x00ff00);
    fg.x = -width / 2;
    fg.visible = true;

    return { bg, fg };
};


const spawnEnemy = (app: Application, player: Player, count: number) => {
    for (let i = 0; i < count; i++) {
        const enemy = Sprite.from('enemy') as Enemy;
        enemy.anchor.set(0.5);
        enemy.scale.set(0.15);
        enemy.speed = 2.5;
        enemy.enemyType = 'normal';

        const maxHealth = 4;
        enemy.health = maxHealth;
        enemy.maxHealth = maxHealth;

        enemy.damageCooldown = 0;
        enemy.isChargingAttack = false;
        enemy.chargeTimer = 0;

        enemy.hitbox = createHitbox(ENEMY_HITBOX_SIZE, ENEMY_HITBOX_SIZE, 0xFF0000) as Hitbox;

        const { bg, fg } = createHealthBar(ENEMY_HP_BAR_WIDTH, ENEMY_HP_BAR_HEIGHT);

        const scaledHeight = enemy.texture.height * enemy.scale.y;

        const yOffset = -scaledHeight / 2 - 180;

        bg.y = yOffset;
        fg.y = yOffset;

        enemy.addChild(bg);
        enemy.addChild(fg);
        enemy.healthBarBg = bg;
        enemy.healthBarFg = fg;

        const spawnDistanceX = (app.screen.width / 2) + 100;
        const spawnDistanceY = (app.screen.height / 2) + 100;
        const angle = Math.random() * Math.PI * 2;
        enemy.x = player.x + Math.cos(angle) * spawnDistanceX;
        enemy.y = player.y + Math.sin(angle) * spawnDistanceY;

        enemy.hitbox.x = enemy.x;
        enemy.hitbox.y = enemy.y;

        enemies.push(enemy);
        app.stage.addChild(enemy.hitbox);
        app.stage.addChild(enemy);
    }
};

const spawnBoss = (app: Application, player: Player, count: number) => {
    for (let i = 0; i < count; i++) {
        const boss = Sprite.from('boss') as Enemy;
        boss.anchor.set(0.5);
        boss.scale.set(0.3);
        boss.speed = 1.5;
        boss.enemyType = 'boss';

        const maxHealth = 50;
        boss.health = maxHealth;
        boss.maxHealth = maxHealth;
        boss.isBoss = true;

        boss.damageCooldown = 0;
        boss.isChargingAttack = false;
        boss.chargeTimer = 0;

        const bossHitboxSize = ENEMY_HITBOX_SIZE * 3;
        boss.hitbox = createHitbox(bossHitboxSize, bossHitboxSize, 0xFF0000) as Hitbox;

        const { bg, fg } = createHealthBar(BOSS_HP_BAR_WIDTH, BOSS_HP_BAR_HEIGHT);

        const scaledHeight = boss.texture.height * boss.scale.y;

        const yOffset = -scaledHeight / 2 - 190;

        bg.y = yOffset;
        fg.y = yOffset;

        boss.addChild(bg);
        boss.addChild(fg);
        boss.healthBarBg = bg;
        boss.healthBarFg = fg;

        // Логіка спавну
        const spawnDistanceX = (app.screen.width / 2) + 100;
        const spawnDistanceY = (app.screen.height / 2) + 100;
        const angle = Math.random() * Math.PI * 2;
        boss.x = player.x + Math.cos(angle) * spawnDistanceX;
        boss.y = player.y + Math.sin(angle) * spawnDistanceY;

        boss.hitbox.x = boss.x;
        boss.hitbox.y = boss.y;

        enemies.push(boss);
        app.stage.addChild(boss.hitbox);
        app.stage.addChild(boss);
    }
};

const spawnBat = (app: Application, player: Player, count: number) => {
    for (let i = 0; i < count; i++) {
        const bat = Sprite.from('bat') as Enemy;
        bat.anchor.set(0.5);
        bat.scale.set(0.12);
        bat.speed = BAT_SPEED;
        bat.enemyType = 'bat';

        const maxHealth = BAT_HEALTH;
        bat.health = maxHealth;
        bat.maxHealth = maxHealth;

        bat.damageCooldown = 0;
        bat.isChargingAttack = false;
        bat.chargeTimer = 0;

        bat.hitbox = createHitbox(BAT_HITBOX_SIZE, BAT_HITBOX_SIZE, 0xFF0000) as Hitbox;

        const spawnDistanceX = (app.screen.width / 2) + 100;
        const spawnDistanceY = (app.screen.height / 2) + 100;
        const angle = Math.random() * Math.PI * 2;

        bat.x = player.x + Math.cos(angle) * spawnDistanceX;
        bat.y = player.y + Math.sin(angle) * spawnDistanceY;

        bat.hitbox.x = bat.x;
        bat.hitbox.y = bat.y;

        enemies.push(bat);
        app.stage.addChild(bat.hitbox);
        app.stage.addChild(bat);
    }
};


export const updateEnemies = (app: Application, player: Player, gameState: GameState, ticker: Ticker) => {
    const { playerStats } = gameState;

    // Логіка хвиль
    const waveConfig = gameState.currentWaveConfig;
    if (!waveConfig) return;

    if (gameState.waveStatus === 'SPAWNING') {
        gameState.waveSpawnTimer += ticker.deltaMS;
        if (gameState.enemiesSpawnedThisWave < waveConfig.totalEnemies) {
            if (gameState.waveSpawnTimer >= waveConfig.spawnIntervalMs) {
                gameState.waveSpawnTimer = 0;
                const enemiesToSpawn = waveConfig.enemiesPerSpawn;

                switch (waveConfig.enemyType) {
                    case 'boss':
                        spawnBoss(app, player, enemiesToSpawn);
                        break;
                    case 'bat':
                        spawnBat(app, player, enemiesToSpawn);
                        break;
                    case 'normal':
                    default:
                        spawnEnemy(app, player, enemiesToSpawn);
                        break;
                }

                gameState.enemiesSpawnedThisWave += enemiesToSpawn;
            }
        } else {
            gameState.waveStatus = 'WAITING';
        }
    }
    else if (gameState.waveStatus === 'WAITING') {
        if (enemies.length === 0) {
            gameState.waveStatus = 'BETWEEN_Waves';
            gameState.waveSpawnTimer = 0;
        }
    }
    else if (gameState.waveStatus === 'BETWEEN_Waves') {
        gameState.waveSpawnTimer += ticker.deltaMS;
        if (gameState.waveSpawnTimer >= TIME_BETWEEN_WAVES_MS) {
            gameState.currentWaveIndex++;
            gameState.enemiesSpawnedThisWave = 0;
            gameState.waveSpawnTimer = 0;
            gameState.waveStatus = 'SPAWNING';
            gameState.currentWaveConfig = generateWaveConfig(gameState.currentWaveIndex);
        }
    }

    // --- Оновлення кожного ворога ---
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];


        if (enemy.healthBarBg && enemy.healthBarFg) {
            const healthPercent = Math.max(0, enemy.health / enemy.maxHealth);
            enemy.healthBarFg.width = enemy.healthBarBg.width * healthPercent;
        }


        if (enemy.damageCooldown > 0) {
            enemy.damageCooldown -= ticker.deltaTime;
        }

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


        if (enemy.enemyType === 'bat') {
            const isTouchingPlayer = checkCollision(player.hitbox, enemy.hitbox);
            if (isTouchingPlayer && playerStats.damageCooldown <= 0) {
                playerStats.health -= 1;
                playerStats.damageCooldown = PLAYER_IFRAMES;
                dispatchPlayerHealthUpdate(playerStats);
                if (playerStats.health <= 0) {
                    triggerGameOver(app, gameState);
                    return;
                }
            }
        }

        else {
            const isTouchingPlayer = checkCollision(player.hitbox, enemy.hitbox);
            if (enemy.isChargingAttack) {
                enemy.chargeTimer -= ticker.deltaTime;
                if (enemy.chargeTimer <= 0) {
                    enemy.isChargingAttack = false;
                    const stillTouching = checkCollision(player.hitbox, enemy.hitbox);
                    if (stillTouching && playerStats.damageCooldown <= 0) {
                        playerStats.health -= 1;
                        playerStats.damageCooldown = PLAYER_IFRAMES;
                        dispatchPlayerHealthUpdate(playerStats);
                        if (playerStats.health <= 0) {
                            triggerGameOver(app, gameState);
                            return;
                        }
                    }
                }
            } else if (isTouchingPlayer && playerStats.damageCooldown <= 0) {
                enemy.isChargingAttack = true;
                enemy.chargeTimer = enemy.enemyType === 'boss'
                    ? ENEMY_ATTACK_CHARGE_TIME_BOSS
                    : ENEMY_ATTACK_CHARGE_TIME_NORMAL;
            }
        }

        if (enemy.health <= 0) {
            let gemTexture = 'gem';
            let xpValue = GEM_XP_VALUE;
            if (enemy.isBoss) {
                gemTexture = 'gem_boss';
                xpValue = BOSS_GEM_XP_VALUE;
            }
            else if (enemy.enemyType === 'bat') {
                xpValue = 2;
            }
            const gem = Sprite.from(gemTexture) as ExperienceGem;
            gem.anchor.set(0.5);
            gem.scale.set(0.1);
            gem.x = enemy.x;
            gem.y = enemy.y;
            gem.xpValue = xpValue;
            gems.push(gem);
            app.stage.addChild(gem);

            if (enemy.enemyType !== 'bat' && Math.random() < HEART_DROP_CHANCE) {
                const heart = Sprite.from('heart') as HealthPack;
                heart.anchor.set(0.5);
                heart.scale.set(0.1);
                heart.x = enemy.x;
                heart.y = enemy.y + 10;
                heart.healAmount = HEART_HEAL_AMOUNT;
                healthPacks.push(heart);
                app.stage.addChild(heart);
            }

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