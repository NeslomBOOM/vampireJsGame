import React, { useRef, useEffect } from 'react';
import { Sprite, Application, Graphics } from 'pixi.js';

// --- Стан клавіатури ---
const keyboardState: { [key: string]: boolean } = {};
const handleKeyDown = (e: KeyboardEvent) => { keyboardState[e.code] = true };
const handleKeyUp = (e: KeyboardEvent) => { keyboardState[e.code] = false };

// --- Статистика Гравця ---
const playerStats = {
    speed: 5, health: 20, maxHealth: 20, damageCooldown: 0,
    auraDamage: 1, auraSize: 100,
    whipLevel: 0, whipDamage: 5, whipCooldown: 180, whipTimer: 0,
    playerFacing: 'right',
    whipHitboxWidth: 150, whipHitboxHeight: 40,
};

// --- Типи ---
interface Player extends Sprite { vx: number; vy: number; hitbox: Graphics; }
interface Enemy extends Sprite {
    speed: number;
    health: number;
    damageCooldown: number;
    isChargingAttack: boolean;
    chargeTimer: number;
    hitbox: Graphics;
}
interface ExperienceGem extends Sprite { xpValue: number }
interface HealthPack extends Sprite { healAmount: number }
interface Hitbox extends Graphics { lifetime: number; damage: number; enemiesHit: Enemy[] }

// --- Масиви сутностей ---
const enemies: Enemy[] = [];
const gems: ExperienceGem[] = [];
const healthPacks: HealthPack[] = [];
const activeHitboxes: Hitbox[] = [];
let aura: Sprite | null = null;
let isPausedGlobally = false;

// --- Допоміжні функції ---
const checkCollision = (obj1: Sprite | Graphics, obj2: Sprite | Graphics): boolean => {
    const bounds1 = obj1.getBounds();
    const bounds2 = obj2.getBounds();
    return bounds1.x < bounds2.x + bounds2.width &&
        bounds1.x + bounds1.width > bounds2.x &&
        bounds1.y < bounds2.y + bounds2.height &&
        bounds1.y + bounds1.height > bounds2.y;
};

const BASE_AURA_RADIUS = 250;

const redrawAura = () => {
    if (aura) {
        const newScale = playerStats.auraSize / BASE_AURA_RADIUS;
        aura.scale.set(newScale);
    }
};

// --- React Компонент ---
const GameCanvas: React.FC = () => {
    const pixiContainerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<Application | null>(null);
    const playerRef = useRef<Player | null>(null);

    useEffect(() => {
        // (Без змін на початку useEffect)
        if (!pixiContainerRef.current) {
            console.warn("Pixi container ref is not available yet.");
            return;
        }

        let isCancelled = false;
        console.log("Initializing Pixi App...");

        Object.assign(playerStats, {
            speed: 5, health: 20, maxHealth: 20, damageCooldown: 0,
            auraDamage: 1, auraSize: 100, whipLevel: 0, whipDamage: 5,
            whipCooldown: 180, whipTimer: 0, playerFacing: 'right'
        });

        const container = pixiContainerRef.current;
        const app = new Application();
        appRef.current = app;

        // --- Обробники подій ---
        const handlePause = () => {
            console.log("%cPIXI: Received 'pause-game'", "color: red; font-weight: bold;");
            isPausedGlobally = true;
            appRef.current?.ticker.stop();
        };
        const handleUnpause = () => {
            console.log("%cPIXI: Received 'unpause-game'", "color: green; font-weight: bold;");
            isPausedGlobally = false;
            if (appRef.current && !appRef.current.ticker.started) appRef.current.ticker.start();
        };
        const handleApplyUpgrade = (event: Event) => {
            const { type } = (event as CustomEvent).detail;
            switch (type) {
                case 'player_speed': playerStats.speed += 1; break;
                case 'aura_damage': playerStats.auraDamage += 1; break;
                case 'aura_size': playerStats.auraSize *= 1.2; redrawAura(); break;
                case 'whip_upgrade':
                    if (playerStats.whipLevel === 0) playerStats.whipTimer = playerStats.whipCooldown;
                    playerStats.whipLevel++; playerStats.whipDamage += 3; playerStats.whipCooldown *= 0.95;
                    break;
            }
        };
        const handleResize = () => {
            if (appRef.current && playerRef.current && !isCancelled) {
                appRef.current.renderer.resize(window.innerWidth, window.innerHeight);
                playerRef.current.x = appRef.current.screen.width / 2;
                playerRef.current.y = appRef.current.screen.height / 2;
                appRef.current.stage.x = 0;
                appRef.current.stage.y = 0;
            }
        };

        // --- Ініціалізація гри ---
        const initGame = async () => {
            try {
                if (isCancelled) return;

                await app.init({
                    width: window.innerWidth,
                    height: window.innerHeight,
                    backgroundColor: 0x1a1a1a
                });
                if (isCancelled) return;

                container.appendChild(app.renderer.canvas as HTMLCanvasElement);

                // Створюємо гравця
                const player = Sprite.from('player') as Player;
                player.anchor.set(0.5);
                player.scale.set(0.15);
                player.x = app.screen.width / 2;
                player.y = app.screen.height / 2;
                player.vx = 0; player.vy = 0;

                player.hitbox = new Graphics();
                const playerHitboxSize = 30;
                player.hitbox.rect( // Малюємо прямокутник
                    -playerHitboxSize / 2,
                    -playerHitboxSize / 2,
                    playerHitboxSize,
                    playerHitboxSize
                )
                    .fill({ color: 0x00FF00, alpha: 0 });

                player.hitbox.x = player.x;
                player.hitbox.y = player.y;


                // Аура
                aura = Sprite.from('aura') as Sprite;
                if (aura) {
                    aura.anchor.set(0.5);
                    aura.x = player.x;
                    aura.y = player.y;

                    app.stage.addChild(aura);
                    redrawAura();
                } else {
                    console.error("ПОМИЛКА: Не вдалося завантажити/створити спрайт аури!");
                }

                app.stage.addChild(player.hitbox);
                app.stage.addChild(player);
                playerRef.current = player;

                let spawnTimer = 0;
                const spawnCooldown = 1000;

                // --- Головний цикл ---
                app.ticker.add((ticker) => {
                    if (isCancelled || !playerRef.current) return;
                    const player = playerRef.current;

                    // Спавн ворогів
                    spawnTimer += ticker.deltaMS;
                    if (spawnTimer >= spawnCooldown) {
                        spawnTimer = 0;
                        const enemy = Sprite.from('enemy') as Enemy;
                        enemy.anchor.set(0.5);
                        enemy.scale.set(0.15);
                        enemy.speed = 2; enemy.health = 3; enemy.damageCooldown = 0;
                        enemy.isChargingAttack = false;
                        enemy.chargeTimer = 0;

                        enemy.hitbox = new Graphics();
                        const enemyHitboxSize = 25;
                        enemy.hitbox.rect( // Малюємо
                            -enemyHitboxSize / 2,
                            -enemyHitboxSize / 2,
                            enemyHitboxSize,
                            enemyHitboxSize
                        )
                            .fill({ color: 0xFF0000, alpha: 0 });

                        const side = Math.floor(Math.random() * 4);
                        const screen = app.screen;
                        switch (side) {
                            case 0: enemy.x = Math.random() * screen.width; enemy.y = -enemy.height / 2 - 10; break;
                            case 1: enemy.x = screen.width + enemy.width / 2 + 10; enemy.y = Math.random() * screen.height; break;
                            case 2: enemy.x = Math.random() * screen.width; enemy.y = screen.height + enemy.height / 2 + 10; break;
                            case 3: enemy.x = -enemy.width / 2 - 10; enemy.y = Math.random() * screen.height; break;
                        }

                        enemy.hitbox.x = enemy.x;
                        enemy.hitbox.y = enemy.y;

                        enemies.push(enemy);
                        app.stage.addChild(enemy.hitbox);
                        app.stage.addChild(enemy);
                    }

                    // Рух гравця
                    player.vx = 0; player.vy = 0;

                    let movingHorizontally = 0;

                    if (keyboardState['KeyW'] || keyboardState['ArrowUp']) player.vy = -playerStats.speed;
                    if (keyboardState['KeyS'] || keyboardState['ArrowDown']) player.vy = playerStats.speed;
                    if (keyboardState['KeyA'] || keyboardState['ArrowLeft']) {
                        player.vx = -playerStats.speed;
                        movingHorizontally = -1;
                    }
                    if (keyboardState['KeyD'] || keyboardState['ArrowRight']) {
                        player.vx = playerStats.speed;
                        movingHorizontally = 1;
                    }
                    if (player.vx !== 0 && player.vy !== 0) { player.vx *= 0.7071; player.vy *= 0.7071; }
                    player.x += player.vx * ticker.deltaTime;
                    player.y += player.vy * ticker.deltaTime;

                    if (player.hitbox) {
                        player.hitbox.x = player.x;
                        player.hitbox.y = player.y;
                    }

                    if (aura) {
                        aura.x = player.x;
                        aura.y = player.y;
                    }

                    if (movingHorizontally === -1) {
                        player.scale.x = -Math.abs(player.scale.y);
                        playerStats.playerFacing = 'left';
                    } else if (movingHorizontally === 1) {
                        player.scale.x = Math.abs(player.scale.y);
                        playerStats.playerFacing = 'right';
                    }

                    if (playerStats.damageCooldown > 0) {
                        playerStats.damageCooldown -= ticker.deltaTime;
                        player.tint = 0xFF0000;
                        player.visible = Math.floor(playerStats.damageCooldown / 4) % 2 === 0;
                    } else {
                        player.tint = 0xFFFFFF;
                        player.visible = true;
                    }

                    // Батіг
                    if (playerStats.whipLevel > 0) {
                        playerStats.whipTimer += ticker.deltaTime;
                        if (playerStats.whipTimer >= playerStats.whipCooldown) {
                            playerStats.whipTimer = 0;

                            const whipHitbox = new Graphics() as Hitbox;
                            let xPos, yPos;

                            // Центруємо хітбокс вертикально відносно гравця
                            yPos = player.y - (playerStats.whipHitboxHeight / 2);

                            // Атакуємо в напрямку, куди ДИВИТЬСЯ гравець
                            if (playerStats.playerFacing === 'right') {
                                // Починаємо від правого краю гравця
                                // (player.width враховує scale 0.15)
                                xPos = player.x + (player.width / 2);
                            } else { // 'left'
                                // Починаємо від лівого краю гравця і малюємо вліво
                                xPos = player.x - (player.width / 2) - playerStats.whipHitboxWidth;
                            }

                            whipHitbox.rect(xPos, yPos, playerStats.whipHitboxWidth, playerStats.whipHitboxHeight)
                                .fill({ color: 0xFFFFFF, alpha: 0.5 });

                            whipHitbox.lifetime = 15;
                            whipHitbox.damage = playerStats.whipDamage;
                            whipHitbox.enemiesHit = [];
                            app.stage.addChild(whipHitbox);
                            activeHitboxes.push(whipHitbox);
                        }
                    }

                    // Хітбокси
                    for (let i = activeHitboxes.length - 1; i >= 0; i--) {
                        const hitbox = activeHitboxes[i];
                        hitbox.lifetime -= ticker.deltaTime;
                        if (hitbox.lifetime <= 0) {
                            app.stage.removeChild(hitbox);
                            hitbox.destroy();
                            activeHitboxes.splice(i, 1);
                        } else {
                            for (const enemy of enemies) {
                                if (!hitbox.enemiesHit.includes(enemy) && checkCollision(hitbox, enemy.hitbox)) {
                                    enemy.health -= hitbox.damage;
                                    hitbox.enemiesHit.push(enemy);
                                }
                            }
                        }
                    }

                    // Вороги
                    for (let i = enemies.length - 1; i >= 0; i--) {
                        const enemy = enemies[i];
                        if (enemy.damageCooldown > 0) enemy.damageCooldown -= ticker.deltaTime;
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
                        if (aura && enemy.damageCooldown <= 0 && checkCollision(aura, enemy.hitbox)) { // <--- ВИПРАВЛЕНО
                            enemy.health -= playerStats.auraDamage;
                            enemy.damageCooldown = 30;
                        }
                        const isTouchingPlayer = checkCollision(player.hitbox, enemy.hitbox);

                        if (enemy.isChargingAttack) {
                            // 1. Ворог ВЖЕ заряджає атаку
                            enemy.chargeTimer -= ticker.deltaTime;

                            if (!isTouchingPlayer) {
                                // Гравець втік! Скасовуємо атаку.
                                enemy.isChargingAttack = false;
                                enemy.tint = 0xFFFFFF; // Повертаємо колір
                            } else if (enemy.chargeTimer <= 0) {
                                // Час вийшов, і гравець все ще тут. АТАКУЄМО!
                                enemy.isChargingAttack = false;
                                enemy.tint = 0xFFFFFF; // Повертаємо колір

                                if (playerStats.damageCooldown <= 0) {
                                    playerStats.health -= 1;
                                    playerStats.damageCooldown = 90; // I-frames для гравця
                                    window.dispatchEvent(new CustomEvent('player-hit', {
                                        detail: { health: { current: playerStats.health, max: playerStats.maxHealth } }
                                    }));

                                    if (playerStats.health <= 0) {
                                        window.dispatchEvent(new Event('game-over'));
                                        app.ticker.stop();
                                        isPausedGlobally = true;
                                    }
                                }
                            }
                        } else if (isTouchingPlayer && playerStats.damageCooldown <= 0) {
                            // 2. Гравець щойно торкнувся. Починаємо зарядку.
                            enemy.isChargingAttack = true;
                            enemy.chargeTimer = 1;
                            enemy.tint = 0xFF0000;
                        }

                        // Смерть ворога
                        if (enemy.health <= 0) {
                            const gem = Sprite.from('gem') as ExperienceGem;
                            gem.anchor.set(0.5);
                            gem.scale.set(0.1);
                            gem.x = enemy.x;
                            gem.y = enemy.y;
                            gem.xpValue = 10;
                            gems.push(gem);
                            app.stage.addChild(gem);

                            const dropChance = 0.05;
                            if (Math.random() < dropChance) {
                                const heart = Sprite.from('heart') as HealthPack;
                                heart.anchor.set(0.5);
                                heart.scale.set(0.1);
                                heart.x = enemy.x;
                                heart.y = enemy.y; // З'являється там же, де й гем
                                heart.healAmount = 2; // Кількість лікування
                                healthPacks.push(heart);
                                app.stage.addChild(heart);
                            }
                            app.stage.removeChild(enemy); // Видаляємо спрайт
                            if (enemy.hitbox) {
                                app.stage.removeChild(enemy.hitbox); // Видаляємо хітбокс
                                enemy.hitbox.destroy(); // Знищуємо хітбокс
                            }
                            enemy.destroy(); // Знищуємо спрайт
                            enemies.splice(i, 1);
                        }
                    }

                    // Геми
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

                    for (let i = healthPacks.length - 1; i >= 0; i--) {
                        const heart = healthPacks[i];
                        if (checkCollision(player.hitbox, heart)) {

                            // Застосовуємо лікування, але не більше maxHealth
                            playerStats.health = Math.min(
                                playerStats.maxHealth,
                                playerStats.health + heart.healAmount
                            );

                            // Оновлюємо UI (подібно до 'player-hit', але для лікування)
                            // Ваш UI компонент може слухати цю подію, щоб оновити health bar
                            window.dispatchEvent(new CustomEvent('player-healed', {
                                detail: { health: { current: playerStats.health, max: playerStats.maxHealth } }
                            }));

                            // Видаляємо серце
                            app.stage.removeChild(heart);
                            heart.destroy();
                            healthPacks.splice(i, 1);
                        }
                    }
                });

                if (isPausedGlobally) app.ticker.stop();
                window.addEventListener('resize', handleResize);

            } catch (err) {
                console.error('Помилка під час ініціалізації Pixi або завантаження ассетів:', err);
            }
        };

        // --- Додаємо слухачі ---
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        window.addEventListener('pause-game', handlePause);
        window.addEventListener('unpause-game', handleUnpause);
        window.addEventListener('apply-upgrade', handleApplyUpgrade);

        initGame();

        // --- CLEANUP ---
        return () => {
            isCancelled = true;
            console.log("Очищення Pixi App...");

            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            window.removeEventListener('pause-game', handlePause);
            window.removeEventListener('unpause-game', handleUnpause);
            window.removeEventListener('apply-upgrade', handleApplyUpgrade);
            window.removeEventListener('resize', handleResize);

            enemies.length = 0;
            gems.length = 0;
            activeHitboxes.length = 0;
            healthPacks.length = 0;
            aura = null;
            playerRef.current = null;

            const app = appRef.current;
            if (app) {
                try {
                    if (app.ticker?.started) app.ticker.stop();
                    if (app.renderer) {
                        app.destroy(true, { children: true, texture: false });
                    } else {
                        console.warn("⚠️ Pixi renderer already destroyed or undefined.");
                    }
                } catch (err) {
                    console.error("❌ Error during Pixi destroy:", err);
                }
            } else {
                console.warn("⚠️ appRef.current is null, nothing to destroy.");
            }

            appRef.current = null;
            console.log("Pixi App знищено.");
        };
    }, []);

    return <div ref={pixiContainerRef} className="game-canvas-container" />;
};

export default GameCanvas;
