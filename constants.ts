import React from 'react';
import { Braces, Code, Database, FileCode, Gem, Paintbrush, TerminalSquare, Coffee } from 'lucide-react';

export interface LanguageOption {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const LANGUAGES: LanguageOption[] = [
  { value: 'javascript', label: 'JavaScript', icon: Braces },
  { value: 'typescript', label: 'TypeScript', icon: Braces },
  { value: 'python', label: 'Python', icon: FileCode },
  { value: 'java', label: 'Java', icon: Coffee },
  { value: 'csharp', label: 'C#', icon: FileCode },
  { value: 'go', label: 'Go', icon: FileCode },
  { value: 'rust', label: 'Rust', icon: FileCode },
  { value: 'ruby', label: 'Ruby', icon: Gem },
  { value: 'php', label: 'PHP', icon: FileCode },
  { value: 'html', label: 'HTML', icon: Code },
  { value: 'css', label: 'CSS', icon: Paintbrush },
  { value: 'sql', label: 'SQL', icon: Database },
  { value: 'bash', label: 'Bash', icon: TerminalSquare },
];

export const THEME_COLORS = [
  { name: 'indigo', hsl: '262.1 83.3% 57.8%' },
  { name: 'blue', hsl: '221.2 83.2% 53.3%' },
  { name: 'green', hsl: '142.1 76.2% 36.3%' },
  { name: 'orange', hsl: '24.6 95% 53.1%' },
  { name: 'rose', hsl: '346.8 77.2% 49.8%' },
];
