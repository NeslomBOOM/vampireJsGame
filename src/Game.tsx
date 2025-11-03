import React, { useState, useEffect } from 'react';
import { Assets } from 'pixi.js';

// Імпортуємо ВСІ наші компоненти
import LoadingScreen from './components/LoadingScreen/LoadingScreen';
import MainMenu from './components/MainMenu/MainMenu';
import GameCanvas from './components/GameCanvas';
import LevelUpScreen from './components/LevelUpScreen/LevelUpScreen';
import GameOverScreen from './components/GameOverScreen/GameOverScreen';

import './index.css';

const loadGameAssets = async () => {
    try {
        // Створюємо список всіх асетів
        const assets = [
            { alias: 'enemy', src: 'enemy.png' },
            { alias: 'boss', src: 'boss.png' },
            { alias: 'gem', src: 'gem.png' },
            { alias: 'gem_boss', src: 'gem_boss.png' },
            { alias: 'heart', src: 'heart.png' },
            { alias: 'aura', src: 'aura.png' },
            { alias: 'background_tile', src: 'background_tile.png' },
            { alias: 'attack_slash', src: 'attack_slash.png' },
            { alias: 'player_anim', src: 'walk_down_animation.json' }
        ];

        const assetsToLoad = [];

        for (const asset of assets) {
            if (!Assets.cache.has(asset.alias)) {
                // Додаємо його, ТІЛЬКИ ЯКЩО не існує
                Assets.add(asset);
            }
            assetsToLoad.push(asset.alias);
        }

        await Assets.load(assetsToLoad);

    } catch (e) {
        console.error("Error loading assets:", e);
    }
};


const Game: React.FC = () => {
    const [gameState, setGameState] = useState<'LOADING' | 'MAIN_MENU' | 'PLAYING' | 'GAME_OVER'>('LOADING');

    // --- Ігрові стани ---
    const [currentXP, setCurrentXP] = useState(0);
    const [currentLevel, setCurrentLevel] = useState(1);
    const xpToNextLevel = currentLevel * 100;
    const [isLevelingUp, setIsLevelingUp] = useState(false);
    const [playerHealth, setPlayerHealth] = useState({ current: 20, max: 20 });


    useEffect(() => {
        const assetLoadPromise = loadGameAssets();

        // Мінімальний час завантаження
        const minTimePromise = new Promise(resolve => setTimeout(resolve, 2000));

        Promise.all([assetLoadPromise, minTimePromise]).then(() => {
            setGameState('MAIN_MENU');
        });

    }, []);


    // --- Ефект 2: Ігрові слухачі ---
    useEffect(() => {
        if (gameState !== 'PLAYING') {
            return; // Виходимо, якщо ми не в грі
        }

        const handleXPGained = (event: Event) => {
            const { amount } = (event as CustomEvent).detail;
            setCurrentXP(prevXP => {
                const newXP = prevXP + amount;
                if (newXP >= xpToNextLevel) {
                    setCurrentLevel(prevLevel => prevLevel + 1);
                    setIsLevelingUp(true);
                    window.dispatchEvent(new Event('pause-game'));
                    return newXP - xpToNextLevel;
                }
                return newXP;
            });
        };
        const handlePlayerHit = (event: Event) => {
            const { health } = (event as CustomEvent).detail;
            setPlayerHealth(health);
        };
        const handleGameOver = () => {
            setGameState('GAME_OVER');
            window.dispatchEvent(new Event('pause-game'));
        };

        window.addEventListener('xp-gained', handleXPGained);
        window.addEventListener('player-hit', handlePlayerHit);
        window.addEventListener('game-over', handleGameOver);

        return () => {
            window.removeEventListener('xp-gained', handleXPGained);
            window.removeEventListener('player-hit', handlePlayerHit);
            window.removeEventListener('game-over', handleGameOver);
        };
    }, [gameState, xpToNextLevel]);



    const handleStartGame = () => {
        setGameState('PLAYING');
    };

    const handleUpgradeSelected = (upgradeType: string) => {
        window.dispatchEvent(new CustomEvent('apply-upgrade', {
            detail: { type: upgradeType }
        }));
        setIsLevelingUp(false);
        window.dispatchEvent(new Event('unpause-game'));
    };

    const handleRestart = () => {
        setCurrentXP(0);
        setCurrentLevel(1);
        setPlayerHealth({ current: 20, max: 20 });
        setIsLevelingUp(false);
        setGameState('PLAYING');
    };


    // --- ЛОГІКА РЕНДЕРУ ---
    return (
        <div className="app-container">

            {gameState === 'LOADING' && <LoadingScreen />}
            {gameState === 'MAIN_MENU' && <MainMenu onStartGame={handleStartGame} />}
            {gameState === 'GAME_OVER' && <GameOverScreen onRestart={handleRestart} />}


            {gameState === 'PLAYING' && (
                <>
                    {/* GameCanvas тепер керує лише Pixi */}
                    <GameCanvas/>

                    {/* Ігровий UI залишається в React */}
                    <div className="ui-overlay">
                        <h1 className="level-text">Рівень: {currentLevel}</h1>
                        <div className="xp-bar-container">
                            <div
                                className="xp-bar-fill"
                                style={{ width: `${(currentXP / xpToNextLevel) * 100}%` }}
                            ></div>
                        </div>
                        <p className="xp-text">XP: {currentXP} / {xpToNextLevel}</p>

                        <div className="hp-bar-container">
                            <div
                                className="hp-bar-fill"
                                style={{ width: `${(playerHealth.current / playerHealth.max) * 100}%` }}
                            ></div>
                        </div>
                        <p className="hp-text">HP: {playerHealth.current} / {playerHealth.max}</p>
                    </div>

                    {/* Модальне вікно Level Up */}
                    {isLevelingUp && (
                        <LevelUpScreen onUpgradeSelected={handleUpgradeSelected} />
                    )}
                </>
            )}
        </div>
    );
}

export default Game;

