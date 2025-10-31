import React, { useState, useEffect } from 'react';
import { Assets } from 'pixi.js';
import {GameState} from "./types/types.ts";

// Імпортуємо ВСІ наші компоненти
import LoadingScreen from './components/LoadingScreen/LoadingScreen';
import MainMenu from './components/MainMenu/MainMenu';
import GameCanvas from './components/GameCanvas';
import LevelUpScreen from './components/LevelUpScreen/LevelUpScreen.tsx';
import GameOverScreen from './components/GameOverScreen/GameOverScreen';

import './index.css';

// --- Функція завантаження ассетів  ---
const loadGameAssets = async () => {
    try {
        const assets = [
            { alias: 'player', src: 'player.png' },
            { alias: 'enemy', src: 'enemy.png' },
            { alias: 'boss', src: 'boss.png' },
            { alias: 'gem', src: 'gem.png' },
            { alias: 'gem_boss', src: 'gem_boss.png' },
            { alias: 'heart', src: 'heart.png' },
            { alias: 'aura', src: 'aura.png' },
            { alias: 'background', src: 'background.png' }
        ];

        const assetsToLoad = [];
        for (const asset of assets) {
            if (!Assets.cache.has(asset.alias)) {
                Assets.add(asset);
            }
            assetsToLoad.push(asset.alias);
        }

        await Assets.load(assetsToLoad);

    } catch (e) {
        console.error("Error loading assets:", e);
    }
};


// Це наш НОВИЙ головний компонент
const Game: React.FC = () => {
    // --- Стан потоку програми (з Game.tsx) ---
    const [gameState, setGameState] = useState<GameState>('LOADING');

    // --- Ігрові стани (з вашого App.tsx) ---
    const [currentXP, setCurrentXP] = useState(0);
    const [currentLevel, setCurrentLevel] = useState(1);
    const xpToNextLevel = currentLevel * 100;
    const [isLevelingUp, setIsLevelingUp] = useState(false);
    const [playerHealth, setPlayerHealth] = useState({ current: 20, max: 20 });


    useEffect(() => {
        const assetLoadPromise = loadGameAssets();

        const minTimePromise = new Promise(resolve => setTimeout(resolve, 2000));

        Promise.all([assetLoadPromise, minTimePromise]).then(() => {
            return setGameState('MAIN_MENU');
        });

    }, []);


    // Цей ефект буде вмикатись і вимикатись разом зі станом 'PLAYING'
    useEffect(() => {

        // Якщо ми не граємо (напр. в меню), слухачі не потрібні
        if (gameState !== 'PLAYING') {
            return; // Виходимо
        }

        // Всі функції-обробники з вашого App.tsx
        const handleXPGained = (event: Event) => {
            const { amount } = (event as CustomEvent).detail;
            setCurrentXP(prevXP => {
                const newXP = prevXP + amount;
                if (newXP >= xpToNextLevel) {
                    setCurrentLevel(prevLevel => prevLevel + 1);
                    setIsLevelingUp(true); // <--- Вмикаємо екран Level Up
                    window.dispatchEvent(new Event('pause-game'));
                    return newXP - xpToNextLevel; // Переносимо залишок XP
                }
                return newXP;
            });
        };
        const handlePlayerHit = (event: Event) => {
            const { health } = (event as CustomEvent).detail;
            setPlayerHealth(health);
        };
        const handleGameOver = () => {
            setGameState('GAME_OVER'); // <--- Вмикаємо екран Game Over
            window.dispatchEvent(new Event('pause-game'));
        };

        // Вмикаємо слухачі, коли gameState === 'PLAYING'
        window.addEventListener('xp-gained', handleXPGained);
        window.addEventListener('player-hit', handlePlayerHit);
        window.addEventListener('game-over', handleGameOver);

        // Дуже важливо: вимикаємо слухачі, коли виходимо зі стану 'PLAYING'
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
        // Скидаємо всі ігрові стани до початкових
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
                    <GameCanvas/>

                    {/* Ваш ігровий UI (з App.tsx) */}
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

                    {isLevelingUp && (
                        <LevelUpScreen onUpgradeSelected={handleUpgradeSelected} />
                    )}
                </>
            )}
        </div>
    );
}

export default Game;