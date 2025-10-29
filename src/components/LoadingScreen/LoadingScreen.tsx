import React from 'react';
import './LoadingScreen.css';

const LoadingScreen: React.FC = () => {
    return (
        <div className="loading-container">
            <img src="/gem.png" alt="Loading" className="loading-gem" />
            <div className="loading-text">Завантаження...</div>
        </div>
    );
};

export default LoadingScreen;