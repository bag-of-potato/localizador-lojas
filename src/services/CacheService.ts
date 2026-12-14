const THEME_KEY = 'localizador:theme';
const LEGACY_POSITION_KEY = 'localizador:last-position';

export type ThemePreference = 'light' | 'dark' | 'system';

export class CacheService {
  getTheme(): ThemePreference {
    try {
      localStorage.removeItem(LEGACY_POSITION_KEY);
    } catch {
      // A limpeza não deve impedir a inicialização do app.
    }
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  }

  setTheme(value: ThemePreference): void {
    localStorage.setItem(THEME_KEY, value);
  }
}
