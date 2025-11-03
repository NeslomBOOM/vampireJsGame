import React from 'react';
import './MainMenu.css'; // Імпортуємо наш оновлений CSS

interface MainMenuProps {
    onStartGame: () => void;
}

const MainMenu: React.FC<MainMenuProps> = ({ onStartGame }) => {
    return (
        <div className="menu-container">
            <link
                href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap"
                rel="stylesheet"
            />

            <div className="menu-content">
                <h1 className="menu-title">Vampire Survivors</h1>

                <nav className="menu-nav">
                    <button className="menu-button" onClick={onStartGame}>
                        ГРАТИ
                    </button>
                    <button className="menu-button disabled">КОЛЕКЦІЯ</button>
                    <button className="menu-button disabled">ПОКРАЩЕННЯ</button>
                    <button className="menu-button disabled">НАЛАШТУВАННЯ</button>
                </nav>
            </div>
        </div>
    );
};

export default MainMenu;
