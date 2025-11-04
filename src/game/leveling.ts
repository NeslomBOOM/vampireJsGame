const BASE_XP_REQUIRED = 50;

const XP_GROWTH_RATE = 1.1;

export const getXPForNextLevel = (currentLevel: number): number => {
    const xpNeeded = BASE_XP_REQUIRED * Math.pow(XP_GROWTH_RATE, currentLevel - 1);

    return Math.floor(xpNeeded);
};

