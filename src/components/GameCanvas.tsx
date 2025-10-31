import React, { useRef, useEffect } from 'react';
import { Sprite, Application, TilingSprite, Assets } from 'pixi.js';

import { Player, GameState } from '../types/types';
import { initialPlayerStats, PLAYER_HITBOX_SIZE } from '../game/config';

// --- Імпорти сутностей ---
import { setAura, clearAllEntities } from '../game/entities';

// --- Імпорти логіки ---
import { setupInputListeners, removeInputListeners } from '../game/input';
import { updatePlayer } from '../game/logic/playerLogic';
import { updateEnemies } from '../game/logic/enemyLogic';
import { updateWhip, updateActiveHitboxes, updateAuraDamage } from '../game/logic/weaponLogic';
import { updateGems, updateHealthPacks } from '../game/logic/itemLogic';
import { createHitbox, redrawAura, generateWaveConfig } from '../game/utils';

// --- React Компонент ---
const GameCanvas: React.FC = () => {
    const pixiContainerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<Application | null>(null);
    const playerRef = useRef<Player | null>(null);
    const backgroundRef = useRef<TilingSprite | null>(null);

    // Створюємо реф для стану гри, щоб він був доступний в cleanup
    const gameStateRef = useRef<GameState>({
        isPaused: false,
        playerStats: { ...initialPlayerStats },

        // --- Оновлений початковий стан ---
        currentWaveIndex: 0,
        waveSpawnTimer: 0,
        enemiesSpawnedThisWave: 0,
        waveStatus: 'SPAWNING',

        // Генеруємо конфіг для Хвилі 0
        currentWaveConfig: generateWaveConfig(0),
    });

    useEffect(() => {
        if (!pixiContainerRef.current) return;

        let isCancelled = false;
        const container = pixiContainerRef.current;
        const app = new Application();
        appRef.current = app;

        // Скидаємо стан гри при кожному рендері (важливо для React HMR)
        gameStateRef.current = {
            isPaused: false,
            playerStats: { ...initialPlayerStats },

            currentWaveIndex: 0,
            waveSpawnTimer: 0,
            enemiesSpawnedThisWave: 0,
            waveStatus: 'SPAWNING', // Починаємо одразу зі спавну

            // Генеруємо конфіг для найпершої хвилі (хвилі 0)
            currentWaveConfig: generateWaveConfig(0)
        };
        const gameState = gameStateRef.current;
        const playerStats = gameState.playerStats;

        // --- Обробники подій ---
        const handlePause = () => {
            console.log("%cPIXI: Received 'pause-game'", "color: red;");
            gameState.isPaused = true;
            app.ticker.stop();
        };
        const handleUnpause = () => {
            console.log("%cPIXI: Received 'unpause-game'", "color: green;");
            gameState.isPaused = false;
            if (!app.ticker.started) app.ticker.start();
        };

        const handleApplyUpgrade = (event: Event) => {
            const { type } = (event as CustomEvent).detail;
            switch (type) {
                case 'player_speed': playerStats.speed += 1; break;
                case 'aura_damage': playerStats.auraDamage += 1; break;
                case 'aura_size':
                    playerStats.auraSize *= 1.2;
                    redrawAura(playerStats);
                    break;
                case 'whip_upgrade':
                    if (playerStats.whipLevel === 0) playerStats.whipTimer = playerStats.whipCooldown; // Миттєва атака при апгрейді
                    playerStats.whipLevel++;
                    playerStats.whipDamage += 3;
                    playerStats.whipCooldown *= 0.95;
                    break;
            }
        };

        const handleResize = () => {
            if (appRef.current && playerRef.current && !isCancelled) {
                app.renderer.resize(window.innerWidth, window.innerHeight);
                playerRef.current.x = app.screen.width / 2;
                playerRef.current.y = app.screen.height / 2;
                app.stage.x = 0;
                app.stage.y = 0;

                if (backgroundRef.current) {
                    backgroundRef.current.width = appRef.current.screen.width;
                    backgroundRef.current.height = appRef.current.screen.height;
                }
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

                const bgTexture = Assets.get('background');
                const background = new TilingSprite(
                    bgTexture,
                    app.screen.width,
                    app.screen.height
                );
                backgroundRef.current = background; // Зберігаємо в реф
                app.stage.addChild(background); // Додаємо на сцену

                // Створюємо гравця
                const player = Sprite.from('player') as Player;
                player.anchor.set(0.5);
                player.scale.set(0.2);
                player.x = app.screen.width / 2;
                player.y = app.screen.height / 2;
                player.vx = 0; player.vy = 0;
                player.hitbox = createHitbox(PLAYER_HITBOX_SIZE, 0x00FF00); // Невидимий зелений
                player.hitbox.x = player.x;
                player.hitbox.y = player.y;
                playerRef.current = player;

                // Створюємо ауру
                const auraSprite = Sprite.from('aura') as Sprite;
                auraSprite.anchor.set(0.5);
                auraSprite.x = player.x;
                auraSprite.y = player.y;
                setAura(auraSprite); // Зберігаємо в entities.ts
                redrawAura(playerStats);

                app.stage.addChild(auraSprite);
                app.stage.addChild(player.hitbox);
                app.stage.addChild(player);

                // --- Головний цикл (Ticker) ---
                app.ticker.add((ticker) => {
                    if (isCancelled || !playerRef.current) return;

                    const player = playerRef.current;


                    if (playerStats.damageCooldown > 0) {
                        playerStats.damageCooldown -= ticker.deltaTime;
                    }

                    // Кожен модуль оновлює свою частину гри
                    updatePlayer(player, playerStats, ticker); // Рух

                    // --- Оновлення зброї ---
                    updateWhip(app, player, playerStats, ticker);
                    updateAuraDamage(playerStats);
                    updateActiveHitboxes(app, ticker);

                    // --- Оновлення ворогів (які ЧИТАЮТЬ damageCooldown) ---
                    updateEnemies(app, player, gameState, ticker);

                    // --- Оновлення предметів ---
                    updateGems(app, player);
                    updateHealthPacks(app, player, playerStats);

                    // 1. Знаходимо центр екрану
                    const screenCenterX = app.screen.width / 2;
                    const screenCenterY = app.screen.height / 2;

                    // 2. Зміщуємо 'сцену' (камеру) так,
                    //    щоб гравець завжди був у центрі.
                    app.stage.x = screenCenterX - player.x;
                    app.stage.y = screenCenterY - player.y;

                    if (backgroundRef.current) {
                        backgroundRef.current.x = -app.stage.x;
                        backgroundRef.current.y = -app.stage.y;
                        backgroundRef.current.tilePosition.x = app.stage.x;
                        backgroundRef.current.tilePosition.y = app.stage.y;
                    }
                });

                if (gameState.isPaused) app.ticker.stop();

                // --- Додаємо слухачі ---
                setupInputListeners();
                window.addEventListener('resize', handleResize);
                window.addEventListener('pause-game', handlePause);
                window.addEventListener('unpause-game', handleUnpause);
                window.addEventListener('apply-upgrade', handleApplyUpgrade);

            } catch (err) {
                console.error('Помилка під час ініціалізації Pixi:', err);
            }
        };

        initGame();

        // --- CLEANUP ---
        return () => {
            isCancelled = true;
            console.log("Очищення Pixi App...");

            removeInputListeners();
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('pause-game', handlePause);
            window.removeEventListener('unpause-game', handleUnpause);
            window.removeEventListener('apply-upgrade', handleApplyUpgrade);

            backgroundRef.current = null;
            playerRef.current = null;

            const appToDestroy = appRef.current;
            if (appToDestroy) {
                try {
                    // Спочатку очищуємо всі сутності зі сцени
                    clearAllEntities(appToDestroy);

                    if (appToDestroy.ticker?.started) appToDestroy.ticker.stop();

                    if (appToDestroy.renderer) {
                        appToDestroy.destroy(true, { children: true, texture: false });
                    }
                } catch (err) {
                    console.error("Помилка під час знищення Pixi:", err);
                }
            }
            appRef.current = null;
            console.log("Pixi App знищено.");
        };
    }, []);

    return <div ref={pixiContainerRef} className="game-canvas-container" />;
};

export default GameCanvas;

