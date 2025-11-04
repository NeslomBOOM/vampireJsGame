import React from 'react';
import './LoadingScreen.css';

const LoadingScreen: React.FC = () => {
    return (
        <div className="loading-container">
            <img src="/logo.png" alt="Loading" className="loading-gem" />
            <div className="loading-text">Завантаження...</div>

            <div className="loading-bar-container">
                <div className="loading-bar-fill"></div>
            </div>
        </div>
    );
};

export default LoadingScreen;