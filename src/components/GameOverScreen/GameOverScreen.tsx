import React from 'react';
import './../MainMenu/MainMenu.css';

interface GameOverProps {
    onRestart: () => void;
}

const GameOverScreen: React.FC<GameOverProps> = ({ onRestart }) => {
    return (
        <div className="menu-container">
            <h1 className="menu-title" style={{ color: '#b30000' }}>
                ГРУ ЗАВЕРШЕНО
            </h1>
            <button className="menu-button" onClick={onRestart}>
                СПРОБУВАТИ ЗНОВУ
            </button>
        </div>
    );
};

export default GameOverScreen;