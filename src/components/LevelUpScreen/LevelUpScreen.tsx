import React, { useState, useEffect } from 'react'

// Тип для 'props'
interface Props {
    onUpgradeSelected: (upgradeType: string) => void
}

interface UpgradeOption {
    type: string;
    title: string;
    description: string;
}

// Повний список ВСІХ можливих покращень
const allUpgrades: UpgradeOption[] = [
    { type: 'attack_damage', title: 'Сильніший Удар', description: '+1 до шкоди атаки' },
    { type: 'attack_speed', title: 'Швидша Атака', description: '+15% до швидкості атаки' },
    { type: 'aura_damage', title: 'Активація Аури', description: 'Активує або посилює шкоду аури' },
    { type: 'player_speed', title: 'Швидкість', description: '+0.5 до швидкості гравця' },
    { type: 'aura_size', title: 'Більша Аура', description: '+10% до розміру аури' }
    // Сюди можна додати більше опцій у майбутньому
];

// Алгоритм перемішування (Fisher-Yates)
const shuffleArray = (array: UpgradeOption[]) => {
    const newArray = [...array]; // Копіюємо, щоб не змінити оригінал
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};


const LevelUpScreen: React.FC<Props> = ({ onUpgradeSelected }) => {

    const [selectedUpgrades, setSelectedUpgrades] = useState<UpgradeOption[]>([]);

    const handleSelect = (upgradeType: string) => {
        console.log("Вибрано покращення:", upgradeType)
        onUpgradeSelected(upgradeType)
    }

    useEffect(() => {
        // Перемішуємо та беремо перші 3
        const randomThree = shuffleArray(allUpgrades).slice(0, 3);
        setSelectedUpgrades(randomThree);
    }, []); // [] = запустити тільки один раз

    return (
        <div className="level-up-screen">
            <h1>РІВЕНЬ ПІДВИЩЕНО!</h1>
            <p>Оберіть покращення:</p>

            {selectedUpgrades.map((upgrade) => (
                <div
                    key={upgrade.type} // Обов'язковий унікальний ключ
                    className="level-up-card"
                    onClick={() => handleSelect(upgrade.type)}
                >
                    <h3>{upgrade.title}</h3>
                    <p>{upgrade.description}</p>
                </div>
            ))}


        </div>
    )
}

export default LevelUpScreen

