import React from 'react';
import './GameOverScreen.css';

interface GameOverProps {
    onRestart: () => void;
}

const GameOverScreen: React.FC<GameOverProps> = ({ onRestart }) => {
    return (
        <div className="game-over-container">
            <h1 className="game-over-title">
                ГРУ ЗАВЕРШЕНО
            </h1>
            <button className="game-over-button" onClick={onRestart}>
                СПРОБУВАТИ ЗНОВУ
            </button>
        </div>
    );
};

export default GameOverScreen;

