import React from 'react'

// Тип для 'props'
interface Props {
    onUpgradeSelected: (upgradeType: string) => void
}

const LevelUpScreen: React.FC<Props> = ({ onUpgradeSelected }) => {

    const handleSelect = (upgradeType: string) => {
        console.log("Вибрано покращення:", upgradeType)
        onUpgradeSelected(upgradeType)
    }

    return (
        <div className="level-up-screen">
            <h1>РІВЕНЬ ПІДВИЩЕНО!</h1>
            <p>Оберіть покращення:</p>

            {/* (НОВЕ) Опція для Батога */}
            <div className="level-up-card" onClick={() => handleSelect('whip_upgrade')}>
                <h3>Батіг (Whip)</h3>
                <p>Атакує ворогів горизонтально</p>
            </div>

            <div className="level-up-card" onClick={() => handleSelect('aura_damage')}>
                <h3>Потужніша Аура</h3>
                <p>+1 до шкоди аури</p>
            </div>

            <div className="level-up-card" onClick={() => handleSelect('player_speed')}>
                <h3>Швидкість</h3>
                <p>+1 до швидкості гравця</p>
            </div>

            <div className="level-up-card" onClick={() => handleSelect('aura_size')}>
                <h3>Більша Аура</h3>
                <p>+20% до радіусу аури</p>
            </div>
        </div>
    )
}

export default LevelUpScreen