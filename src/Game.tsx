import React, { useState, useEffect } from 'react';
import { Assets } from 'pixi.js';
// Імпортуємо типи, які нам потрібні
import type { PlayerStats } from "./types/types";
// !!! 1. ІМПОРТУЄМО НОВУ ЛОГІКУ РІВНІВ !!!
import { getXPForNextLevel } from './game/leveling';

// Імпортуємо ВСІ наші компоненти
import LoadingScreen from './components/LoadingScreen/LoadingScreen';
import MainMenu from './components/MainMenu/MainMenu';
import GameCanvas from './components/GameCanvas';
import LevelUpScreen from './components/LevelUpScreen/LevelUpScreen';
import GameOverScreen from './components/GameOverScreen/GameOverScreen';

import './index.css';

//
// --- Логіка завантаження асетів (Виправлена) ---
//
let assetsRegistered = false;
const allGameAssets = [
    { alias: 'enemy', src: 'enemy.png' },
    { alias: 'boss', src: 'boss.png' },
    { alias: 'gem', src: 'gem.png' },
    { alias: 'gem_boss', src: 'gem_boss.png' },
    { alias: 'heart', src: 'heart.png' },
    { alias: 'aura', src: 'aura.png' },
    { alias: 'background_tile', src: 'background_tile.png' },
    { alias: 'attack_slash', src: 'attack_slash.png' },
    { alias: 'player_anim', src: 'walk_down_animation.json' },
    { alias: 'bat', src: 'bat.png' },
    // Destructible props
    { alias: 'barrel', src: 'barrel.png' },
    // Pickups
    { alias: 'magnet', src: 'magnet.png' },
];

const registerGameAssets = () => {
    if (assetsRegistered) return;
    assetsRegistered = true;
    for (const asset of allGameAssets) {
        Assets.add(asset);
    }
};

const loadGameAssets = async () => {
    try {
        registerGameAssets();
        const aliasesToLoad = allGameAssets.map(asset => asset.alias);
        await Assets.load(aliasesToLoad);
    } catch (e) {
        console.error("Error loading assets:", e);
    }
};
//
// --- Кінець логіки завантаження ---
//


// Головний компонент гри
const Game: React.FC = () => {
    // --- Стан гри ---
    const [gameState, setGameState] = useState<'LOADING' | 'MAIN_MENU' | 'PLAYING' | 'LEVEL_UP' | 'GAME_OVER'>('LOADING');

    // --- Ігрові стани ---
    const [currentXP, setCurrentXP] = useState(0); // Досвід *на поточному* рівні
    const [currentLevel, setCurrentLevel] = useState(1);
    const [playerHealth, setPlayerHealth] = useState({ current: 20, max: 20 });
    const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);

    // !!! 2. РОЗРАХУНОК ДОСВІДУ ТЕПЕР ДИНАМІЧНИЙ !!!
    // Розраховуємо, скільки XP потрібно для *наступного* рівня
    const xpToNextLevel = getXPForNextLevel(currentLevel);

    // --- Ефект 1: Завантаження гри (без змін) ---
    useEffect(() => {
        const assetLoadPromise = loadGameAssets();
        const minTimePromise = new Promise(resolve => setTimeout(resolve, 2000));
        Promise.all([assetLoadPromise, minTimePromise]).then(() => {
            setGameState('MAIN_MENU');
        });
    }, []);


    // --- Ефект 2: Ігрові слухачі ---
    useEffect(() => {
        if (gameState !== 'PLAYING' && gameState !== 'LEVEL_UP') {
            return;
        }

        //
        // --- !!! 3. ОНОВЛЕНА ЛОГІКА ОТРИМАННЯ ДОСВІДУ (handleXPGained) !!! ---
        //
        const handleXPGained = (event: Event) => {
            const { amount } = (event as CustomEvent).detail;

            let newXP = currentXP + amount; // Додаємо отриманий досвід
            let newLevel = currentLevel;
            // Отримуємо вартість *поточного* підвищення рівня
            let xpNeeded = getXPForNextLevel(newLevel);

            let leveledUp = false;

            // Використовуємо 'while', щоб обробити кілька рівнів за раз
            while (newXP >= xpNeeded) {
                leveledUp = true;
                newXP -= xpNeeded; // Віднімаємо вартість рівня
                newLevel++; // Підвищуємо рівень
                xpNeeded = getXPForNextLevel(newLevel); // Отримуємо вартість *наступного* рівня
            }

            // Оновлюємо стан React *один раз* після циклу
            setCurrentLevel(newLevel);
            setCurrentXP(newXP); // Зберігаємо залишок XP

            // Якщо ми хоча б раз підвищили рівень, показуємо екран
            if (leveledUp) {
                window.dispatchEvent(new Event('pause-game'));
                window.dispatchEvent(new Event('request-player-stats'));
            }
        };
        //
        // --- КІНЕЦЬ ОНОВЛЕНОЇ ЛОГІКИ ---
        //

        const handlePlayerHit = (event: Event) => {
            const { health } = (event as CustomEvent).detail;
            setPlayerHealth(health);
        };
        const handleGameOver = () => {
            setGameState('GAME_OVER');
            window.dispatchEvent(new Event('pause-game'));
        };
        const handleStatsReceived = (event: Event) => {
            const { stats } = (event as CustomEvent).detail;
            setPlayerStats(stats);
            setGameState('LEVEL_UP');
        };

        // Вмикаємо слухачі
        window.addEventListener('xp-gained', handleXPGained);
        window.addEventListener('player-hit', handlePlayerHit);
        window.addEventListener('game-over', handleGameOver);
        window.addEventListener('player-stats-response', handleStatsReceived);

        // Вимикаємо слухачі
        return () => {
            window.removeEventListener('xp-gained', handleXPGained);
            window.removeEventListener('player-hit', handlePlayerHit);
            window.removeEventListener('game-over', handleGameOver);
            window.removeEventListener('player-stats-response', handleStatsReceived);
        };

        // !!! 4. ДОДАНО ЗАЛЕЖНОСТІ !!!
        // Це гарантує, що 'handleXPGained' завжди має свіжі 'currentXP' та 'currentLevel'
    }, [gameState, currentLevel, currentXP]);



    const handleStartGame = () => {
        setGameState('PLAYING');
    };

    const handleUpgradeSelected = (upgradeType: string) => {
        window.dispatchEvent(new CustomEvent('apply-upgrade', {
            detail: { type: upgradeType }
        }));
        setGameState('PLAYING'); // Повертаємось до гри
        window.dispatchEvent(new Event('unpause-game'));
    };

    const handleRestart = () => {
        // Скидаємо все до початкових значень
        setCurrentXP(0);
        setCurrentLevel(1);
        setPlayerHealth({ current: 20, max: 20 });
        setPlayerStats(null);
        setGameState('PLAYING');
    };


    // --- ЛОГІКА РЕНДЕРУ ---
    return (
        <div className="app-container">

            {gameState === 'LOADING' && <LoadingScreen />}
            {gameState === 'MAIN_MENU' && <MainMenu onStartGame={handleStartGame} />}
            {gameState === 'GAME_OVER' && <GameOverScreen onRestart={handleRestart} />}

            {gameState === 'LEVEL_UP' && playerStats && (
                <LevelUpScreen
                    onUpgradeSelected={handleUpgradeSelected}
                    playerStats={playerStats}
                />
            )}

            {(gameState === 'PLAYING' || gameState === 'LEVEL_UP') && (
                <>
                    <GameCanvas/>
                    <div className="ui-overlay">
                        <h1 className="level-text">Рівень: {currentLevel}</h1>
                        <div className="xp-bar-container">
                            <div
                                className="xp-bar-fill"
                                // !!! 5. ОНОВЛЕНА ЛОГІКА XP БАРУ !!!
                                style={{ width: `${(currentXP / xpToNextLevel) * 100}%` }}
                            ></div>
                        </div>
                        {/* Показуємо XP та скільки потрібно для наступного рівня */}
                        <p className="xp-text">XP: {Math.floor(currentXP)} / {xpToNextLevel}</p>

                        <div className="hp-bar-container">
                            <div
                                className="hp-bar-fill"
                                style={{ width: `${(playerHealth.current / playerHealth.max) * 100}%` }}
                            ></div>
                        </div>
                        <p className="hp-text">HP: {playerHealth.current} / {playerHealth.max}</p>
                    </div>
                </>
            )}
        </div>
    );
}

export default Game;

