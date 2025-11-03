import React, { useRef, useEffect } from 'react';
import { Sprite, AnimatedSprite , Application, TilingSprite, Assets } from 'pixi.js';

import { Player, GameState } from '../types/types';
import { initialPlayerStats, PLAYER_HITBOX_SIZE } from '../game/config';

// --- Імпорти сутностей ---
import { setAura, clearAllEntities } from '../game/entities';

// --- Імпорти логіки ---
import { setupInputListeners, removeInputListeners } from '../game/input';
import { updatePlayer } from '../game/logic/playerLogic';
import { updateEnemies } from '../game/logic/enemyLogic';
import updateBasicAttack, { updateActiveHitboxes, updateAuraDamage } from '../game/logic/weaponLogic';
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
        currentWaveIndex: 0,
        waveSpawnTimer: 0,
        enemiesSpawnedThisWave: 0,
        waveStatus: 'SPAWNING',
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
            waveStatus: 'SPAWNING',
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
            console.log("Applying upgrade:", type); // Для відладки
            switch (type) {
                // Гравець
                case 'player_speed': playerStats.speed += 0.5; break;

                // Аура
                case 'aura_damage':
                    if (playerStats.auraDamage === 0) {
                        playerStats.auraDamage = 0.5; // Активація
                    } else {
                        playerStats.auraDamage += 0.5;
                    }
                    break;
                case 'aura_size':
                    playerStats.auraSize *= 1.1; // 20% збільшення
                    redrawAura(playerStats);
                    break;

                // Нова Атака
                case 'attack_damage':
                    playerStats.attackDamage += 1;
                    break;
                case 'attack_speed':
                    playerStats.attackCooldown *= 0.85; // На 15% швидше
                    break;

            }
        };

        const handleResize = () => {
            if (appRef.current && playerRef.current && !isCancelled) {
                // (Виправлено: отримуємо app з рефу)
                const app = appRef.current;
                app.renderer.resize(window.innerWidth, window.innerHeight);


                if (backgroundRef.current) {
                    backgroundRef.current.width = app.screen.width;
                    backgroundRef.current.height = app.screen.height;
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

                const bgTexture = Assets.get('background_tile');
                const background = new TilingSprite(
                    bgTexture,
                    app.screen.width,
                    app.screen.height
                );
                backgroundRef.current = background;
                app.stage.addChild(background);

                const sheet = Assets.get('player_anim');

                // 2. Вручну збираємо масив текстур з атласу,
                //    використовуючи імена кадрів з вашого .json
                const walkTextures = [
                    sheet.textures['walk_down_01'],
                    sheet.textures['walk_down_02'],
                    sheet.textures['walk_down_03']
                ];

                // Створюємо гравця
                const player = new AnimatedSprite(walkTextures) as Player;
                player.anchor.set(0.5);
                player.scale.set(0.2);
                player.x = app.screen.width / 2;
                player.y = app.screen.height / 2;
                player.vx = 0; player.vy = 0;

                // Налаштування анімації
                player.animationSpeed = 0.1; // Можна налаштувати
                player.stop();

                player.hitbox = createHitbox(PLAYER_HITBOX_SIZE, PLAYER_HITBOX_SIZE, 0x00FF00);

                player.hitbox.x = player.x;
                player.hitbox.y = player.y;
                playerRef.current = player;

                // Створюємо ауру
                const auraSprite = Sprite.from('aura') as Sprite;
                auraSprite.anchor.set(0.5);
                auraSprite.x = player.x;
                auraSprite.y = player.y;
                setAura(auraSprite);
                redrawAura(playerStats); // Встановлюємо початковий розмір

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

                    updatePlayer(player, playerStats, ticker);

                    // --- !!! ВИПРАВЛЕНО: updateWhip -> updateBasicAttack !!! ---
                    updateBasicAttack(app, player, playerStats, ticker);
                    updateAuraDamage(playerStats);
                    updateActiveHitboxes(app, ticker);

                    updateEnemies(app, player, gameState, ticker);
                    updateGems(app, player);
                    updateHealthPacks(app, player, playerStats);

                    // --- Логіка Камери та Фону ---
                    const screenCenterX = app.screen.width / 2;
                    const screenCenterY = app.screen.height / 2;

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
            window.addEventListener('apply-upgrade', handleApplyUpgrade);

            backgroundRef.current = null;
            playerRef.current = null;

            const appToDestroy = appRef.current;
            if (appToDestroy) {
                try {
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

