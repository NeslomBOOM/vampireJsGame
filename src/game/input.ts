export const keyboardState: { [key: string]: boolean } = {};

export const handleKeyDown = (e: KeyboardEvent) => {
    keyboardState[e.code] = true;
};

export const handleKeyUp = (e: KeyboardEvent) => {
    keyboardState[e.code] = false;
};

export const setupInputListeners = () => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
};

export const removeInputListeners = () => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    // Очищуємо стан на випадок, якщо клавіша була затиснута під час очищення
    Object.keys(keyboardState).forEach(key => delete keyboardState[key]);
};