export const palette = {
    primary: '#e94560',
    secondary: '#533483',
    background: '#16213e',
    surface: '#0f3460',
    text: '#ffffff',
    textSecondary: '#a0a0a0',
    error: '#cf6679',
    success: '#4caf50',
    warning: '#ff9800',
    info: '#2196f3',
    border: '#1a1a2e',
};

export const colors = {
    ...palette,
    dark: {
        ...palette,
    },
    light: {
        // Placeholder for light mode colors if we implement them later
        ...palette,
        background: '#ffffff',
        surface: '#f5f5f5',
        text: '#000000',
        textSecondary: '#666666',
    }
};
