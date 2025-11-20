import React, { useState, useEffect } from 'react';
import { PlayerStats } from '../../types/types';
import './LevelUpScreen.css';

// --- Повний список УСІХ можливих покращень ---
const allUpgrades = [
    // Атака
    { type: 'attack_damage', title: 'Сильніший Удар', description: '+2 до шкоди (після кількох піків +1)' },
    { type: 'attack_speed', title: 'Швидша Атака', description: '-10% часу перезарядки (мін. 24 кадри)' },
    // Аура
    { type: 'aura_damage', title: 'Активація Аури', description: 'Вмикає ауру (базова шкода 0.6)' },
    { type: 'aura_size', title: 'Більша Аура', description: '+8% до радіусу аури', requires: 'aura_damage' }, // <--- Залежність
    // Гравець
    { type: 'player_speed', title: 'Швидкість', description: '+0.3 до швидкості (менше після кількох піків)' },
    { type: 'player_health', title: 'Більше Здоров\'я', description: '+4 до макс. HP (+2 лікує одразу)' }
];

// Тип для 'props'
interface Props {
    onUpgradeSelected: (upgradeType: string) => void;
    playerStats: PlayerStats;
}

// --- Функція для перемішування масиву (Fisher-Yates) ---
const shuffleArray = (array: any[]) => {
    let currentIndex = array.length, randomIndex;
    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [
            array[randomIndex], array[currentIndex]
        ];
    }
    return array;
};

const LevelUpScreen: React.FC<Props> = ({ onUpgradeSelected, playerStats }) => {
    const [options, setOptions] = useState<typeof allUpgrades>([]);

    useEffect(() => {
        const availableUpgrades = allUpgrades.filter(upgrade => {
            if (upgrade.requires) {
                if (upgrade.requires === 'aura_damage') {
                    return playerStats.auraDamage > 0;
                }
            }

            if (upgrade.type === 'aura_damage' && playerStats.auraDamage > 0) {
                upgrade.title = 'Сильніша Аура';
                upgrade.description = '+0.4 до шкоди аури';
            }

            return true;
        });

        setOptions(shuffleArray(availableUpgrades).slice(0, 3));

    }, [playerStats]);

    const handleSelect = (upgradeType: string) => {
        onUpgradeSelected(upgradeType);
    };

    return (
        <div className="level-up-overlay">
            <div className="level-up-screen">
                <h1 className="level-up-title">РІВЕНЬ ПІДВИЩЕНО!</h1>
                <p className="level-up-subtitle">Оберіть покращення:</p>

                <div className="level-up-cards-container">
                    {options.map((upgrade) => (
                        <div
                            key={upgrade.type}
                            className="level-up-card"
                            onClick={() => handleSelect(upgrade.type)}
                        >
                            <h3>{upgrade.title}</h3>
                            <p>{upgrade.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default LevelUpScreen;

