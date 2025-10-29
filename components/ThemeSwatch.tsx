import React from 'react';
import { THEME_COLORS } from '../constants';

export const ThemeSwatch = () => {
  const applyColor = (hsl: string) => {
    document.documentElement.style.setProperty('--primary', hsl);
  };

  return (
    <div className="fixed top-4 left-4 z-50 flex items-center gap-2 p-2 rounded-full bg-card/50 backdrop-blur-sm border border-border">
      {THEME_COLORS.map((color) => (
        <button
          key={color.name}
          title={`Set theme to ${color.name}`}
          onClick={() => applyColor(color.hsl)}
          className="w-5 h-5 rounded-full transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
          style={{ backgroundColor: `hsl(${color.hsl})` }}
          data-cursor-pointer
        />
      ))}
    </div>
  );
};
