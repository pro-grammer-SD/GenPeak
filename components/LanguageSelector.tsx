import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { LANGUAGES } from '../constants';
import type { LanguageOption } from '../constants';
import { cn } from '../lib/utils';

interface LanguageSelectorProps {
  language: string;
  onLanguageChange: (language: string) => void;
}

export const LanguageSelector = ({ language, onLanguageChange }: LanguageSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);
  const selectedLanguage = LANGUAGES.find(l => l.value === language) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (lang: LanguageOption) => {
    onLanguageChange(lang.value);
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={selectorRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-11 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        )}
        data-cursor-pointer
      >
        <div className="flex items-center gap-2">
          <selectedLanguage.icon className="h-4 w-4 text-muted-foreground" />
          <span>{selectedLanguage.label}</span>
        </div>
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full mb-2 w-full z-10 max-h-60 overflow-auto rounded-md bg-popover text-popover-foreground shadow-md border border-border"
          >
            <ul>
              {LANGUAGES.map((lang) => (
                <li
                  key={lang.value}
                  className="p-2 hover:bg-accent hover:text-accent-foreground cursor-pointer text-sm"
                  onClick={() => handleSelect(lang)}
                  data-cursor-pointer
                >
                  <div className="flex items-center gap-2">
                    <lang.icon className="h-4 w-4 text-muted-foreground" />
                    <span>{lang.label}</span>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
