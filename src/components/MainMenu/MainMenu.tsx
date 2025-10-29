import React from 'react';
import './MainMenu.css';

interface MainMenuProps {
    onStartGame: () => void;
}

const MainMenu: React.FC<MainMenuProps> = ({ onStartGame }) => {
    return (
        <div className="menu-container">
            <h1 className="menu-title">Vampire Clone</h1>
            <p className="menu-subtitle">(Назва гри - просто приклад)</p>
            <button className="menu-button" onClick={onStartGame}>
                ПОЧАТИ ГРУ
            </button>
        </div>
    );
};

export default MainMenu;