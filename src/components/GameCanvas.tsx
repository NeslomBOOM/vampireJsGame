import React, { useRef, useEffect } from 'react';
// !!! ВИПРАВЛЕНО: Додано AnimatedSprite
import { Sprite, AnimatedSprite , Application, TilingSprite, Assets, Graphics } from 'pixi.js';

// !!! ВИПРАВЛЕНО: Додано Hitbox та Aura
import { Player, GameState, Hitbox, Aura } from '../types/types';
import { initialPlayerStats, PLAYER_HITBOX_SIZE } from '../game/config';

// --- Імпорти сутностей ---
import { setAura, clearAllEntities } from '../game/entities';

// --- Імпорти логіки ---
import { setupInputListeners, removeInputListeners } from '../game/input';
import { updatePlayer } from '../game/logic/playerLogic';
import { updateEnemies } from '../game/logic/enemyLogic';
import { updateBasicAttack, updateActiveHitboxes, updateAuraDamage } from '../game/logic/weaponLogic';
import { updateGems, updateHealthPacks } from '../game/logic/itemLogic';
import { placeScatterBarrels, updateDestructibles } from '../game/logic/destructibleLogic';
import { createHitbox, redrawAura, generateWaveConfig, dispatchPlayerHealthUpdate } from '../game/utils';
import { WORLD_WIDTH, WORLD_HEIGHT, BORDER_INSET, SHOW_BOUNDS_DEBUG, BARREL_MIN_DISTANCE, BARREL_SCATTER_JITTER, BARREL_SPAWN_EXCLUSION_RADIUS } from '../game/config';

// --- React Компонент ---
const GameCanvas: React.FC = () => {
    const pixiContainerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<Application | null>(null);
    const playerRef = useRef<Player | null>(null);
    const backgroundRef = useRef<TilingSprite | null>(null);

    // Функція для генерації початкового стану
    function generateInitialGameState(): GameState {
        return {
            isPaused: false,
            playerStats: { ...initialPlayerStats },
            currentWaveIndex: 0,
            waveSpawnTimer: 0,
            enemiesSpawnedThisWave: 0,
            waveStatus: 'SPAWNING',
            currentWaveConfig: generateWaveConfig(0),
        };
    }

    // Створюємо реф для стану гри
    const gameStateRef = useRef<GameState>(generateInitialGameState());

    useEffect(() => {
        if (!pixiContainerRef.current) return;

        let isCancelled = false;
        const container = pixiContainerRef.current;
        const app = new Application();
        appRef.current = app;

        gameStateRef.current = generateInitialGameState();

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
                case 'player_speed':
                    playerStats.speed += 0.5;
                    break;
                case 'player_health':
                    playerStats.maxHealth += 5;
                    playerStats.health += 5;
                    dispatchPlayerHealthUpdate(playerStats); // Тепер ця функція імпортована
                    break;

                // Аура
                case 'aura_damage':
                    if (playerStats.auraDamage === 0) playerStats.auraDamage = 0.5;
                    else playerStats.auraDamage += 0.5;
                    break;
                case 'aura_size':
                    playerStats.auraSize *= 1.1;
                    redrawAura(playerStats);
                    break;

                // Нова Атака
                case 'attack_damage':
                    playerStats.attackDamage += 1;
                    break;
                case 'attack_speed':
                    playerStats.attackCooldown *= 0.85;
                    break;

            }
        };

        const handleResize = () => {
            if (appRef.current && playerRef.current && !isCancelled) {
                const app = appRef.current;
                app.renderer.resize(window.innerWidth, window.innerHeight);

                if (backgroundRef.current) {
                    // Keep background sized to the world, not the screen
                    backgroundRef.current.width = WORLD_WIDTH;
                    backgroundRef.current.height = WORLD_HEIGHT;
                }
            }
        };

        const handleStatsRequest = () => {
            window.dispatchEvent(new CustomEvent('player-stats-response', {
                detail: { stats: playerStats }
            }));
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

                // --- Фон ---
                const bgTexture = Assets.get('background_tile');
                const background = new TilingSprite(
                    bgTexture,
                    WORLD_WIDTH,
                    WORLD_HEIGHT
                );
                backgroundRef.current = background;
                app.stage.addChild(background);


                const sheet = Assets.get('player_anim');
                // Збираємо кадри анімації з .json
                const walkTextures = [
                    sheet.textures['walk_down_01'],
                    sheet.textures['walk_down_02'],
                    sheet.textures['walk_down_03']
                ];

                const player = new AnimatedSprite(walkTextures) as Player;
                player.anchor.set(0.5);
                player.scale.set(0.2); // Налаштуйте масштаб
                // Початкова позиція в центрі світу
                player.x = WORLD_WIDTH / 2;
                player.y = WORLD_HEIGHT / 2;
                player.vx = 0; player.vy = 0;
                player.animationSpeed = 0.1;
                player.stop();

                player.hitbox = createHitbox(
                    PLAYER_HITBOX_SIZE,
                    PLAYER_HITBOX_SIZE,
                    0x00FF00
                ) as Hitbox;


                player.hitbox.x = player.x;
                player.hitbox.y = player.y;
                playerRef.current = player;

                // --- Створюємо ауру ---
                const auraSprite = Sprite.from('aura') as Aura;
                auraSprite.anchor.set(0.5);
                auraSprite.x = player.x;
                auraSprite.y = player.y;
                auraSprite.damage = 0;
                setAura(auraSprite);
                redrawAura(playerStats);

                app.stage.addChild(auraSprite);
                app.stage.addChild(player.hitbox);
                app.stage.addChild(player);

                // --- Map bounds and perimeter barrels ---
                if (SHOW_BOUNDS_DEBUG) {
                    const border = new Graphics();
                    border.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).stroke({ width: 4, color: 0x44ff44, alpha: 0.5 });
                    app.stage.addChild(border);
                }

                // Scatter barrels sparsely across the whole map
                placeScatterBarrels(
                    app,
                    { minX: 0, minY: 0, maxX: WORLD_WIDTH, maxY: WORLD_HEIGHT },
                    BARREL_MIN_DISTANCE,
                    BARREL_SCATTER_JITTER,
                    BORDER_INSET,
                    { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 },
                    BARREL_SPAWN_EXCLUSION_RADIUS
                );

                // --- Головний цикл (Ticker) ---
                app.ticker.add((ticker) => {
                    if (isCancelled || !playerRef.current) return;

                    const player = playerRef.current;

                    if (playerStats.damageCooldown > 0) {
                        playerStats.damageCooldown -= ticker.deltaTime;
                    }

                    updatePlayer(player, playerStats, ticker); // Рух та анімація

                    updateBasicAttack(app, player, playerStats, ticker);
                    updateAuraDamage(playerStats);
                    updateActiveHitboxes(app, ticker);
                    updateDestructibles(app, ticker.deltaTime);

                    updateEnemies(app, player, gameState, ticker);
                    updateGems(app, player);
                    updateHealthPacks(app, player, playerStats);

                    // --- Границі карти та камера ---
                    // Клемп гравця всередині світу
                    const halfHit = PLAYER_HITBOX_SIZE / 2;
                    const minX = 0 + halfHit;
                    const minY = 0 + halfHit;
                    const maxX = WORLD_WIDTH - halfHit;
                    const maxY = WORLD_HEIGHT - halfHit;
                    if (player.x < minX) player.x = minX;
                    if (player.y < minY) player.y = minY;
                    if (player.x > maxX) player.x = maxX;
                    if (player.y > maxY) player.y = maxY;

                    // Камера: тримаємо видиму область у межах світу
                    const screenHalfW = app.screen.width / 2;
                    const screenHalfH = app.screen.height / 2;
                    let camX = screenHalfW - player.x;
                    let camY = screenHalfH - player.y;

                    // Межі stage з урахуванням розміру світу та екрану
                    const minStageX = Math.min(0, app.screen.width - WORLD_WIDTH);
                    const maxStageX = 0;
                    const minStageY = Math.min(0, app.screen.height - WORLD_HEIGHT);
                    const maxStageY = 0;

                    if (camX < minStageX) camX = minStageX;
                    if (camX > maxStageX) camX = maxStageX;
                    if (camY < minStageY) camY = minStageY;
                    if (camY > maxStageY) camY = maxStageY;

                    app.stage.x = camX;
                    app.stage.y = camY;

                    // Синхронізація хітбоксу гравця та аури після клемпу
                    player.hitbox.x = player.x;
                    player.hitbox.y = player.y;
                    // auraSprite доступна з замикання
                    // @ts-ignore
                    if (typeof auraSprite !== 'undefined' && auraSprite) {
                        // @ts-ignore
                        auraSprite.x = player.x;
                        // @ts-ignore
                        auraSprite.y = player.y;
                    }

                    if (backgroundRef.current) {
                        // Фон розміром зі світ — лишаємо на (0,0)
                        backgroundRef.current.x = 0;
                        backgroundRef.current.y = 0;
                    }
                });

                if (gameState.isPaused) app.ticker.stop();

                // --- Додаємо слухачі ---
                setupInputListeners();
                window.addEventListener('resize', handleResize);
                window.addEventListener('pause-game', handlePause);
                window.addEventListener('unpause-game', handleUnpause);
                window.addEventListener('apply-upgrade', handleApplyUpgrade);
                window.addEventListener('request-player-stats', handleStatsRequest);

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
            window.removeEventListener('request-player-stats', handleStatsRequest);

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

