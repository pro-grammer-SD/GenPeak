import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

interface ThemeSwitcherProps {
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

export const ThemeSwitcher = ({ theme, setTheme }: ThemeSwitcherProps) => {
  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <div className="fixed top-4 right-4 z-50" data-cursor-pointer>
      <button
        onClick={toggleTheme}
        className={`w-14 h-8 rounded-full p-1 flex items-center transition-colors ${
          theme === 'light' ? 'bg-blue-500' : 'bg-gray-700'
        }`}
      >
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 700, damping: 30 }}
          className={`w-6 h-6 rounded-full bg-white flex items-center justify-center ${
            theme === 'dark' ? 'ml-auto' : ''
          }`}
        >
          {theme === 'dark' ? (
            <Moon className="w-4 h-4 text-gray-700" />
          ) : (
            <Sun className="w-4 h-4 text-blue-500" />
          )}
        </motion.div>
      </button>
    </div>
  );
};
