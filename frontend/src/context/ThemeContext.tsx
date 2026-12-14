import React, { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'extra-dark';

interface ThemeContextType {
  theme: Theme;
  isDarkMode: boolean;
  isExtraDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('gruhastha_theme') || localStorage.getItem('grihastha_theme');
    if (saved === 'light' || saved === 'dark' || saved === 'extra-dark') return saved;
    return 'dark';
  });

  useEffect(() => {
    localStorage.setItem('gruhastha_theme', theme);
    const root = document.documentElement;
    if (theme === 'dark' || theme === 'extra-dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (theme === 'extra-dark') {
      root.classList.add('extra-dark');
    } else {
      root.classList.remove('extra-dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDarkMode: theme === 'dark' || theme === 'extra-dark',
        isExtraDark: theme === 'extra-dark',
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
