const BASE_XP_REQUIRED = 30; // XP needed for level 2

const XP_GROWTH_RATE = 1.3; // multiplicative growth per level

export const getXPForNextLevel = (currentLevel: number): number => {
    // currentLevel=1 => 30, L2=>39, L3=>51, L4=>66, L5=>86, etc.
    const xpNeeded = BASE_XP_REQUIRED * Math.pow(XP_GROWTH_RATE, currentLevel - 1);
    return Math.max(1, Math.floor(xpNeeded));
};

