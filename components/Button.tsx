import React from 'react';
import { motion } from 'framer-motion';

// FIX: Use React.ComponentProps<typeof motion.button> to get the correct props for a motion.button,
// which resolves the type conflict with React.ButtonHTMLAttributes.
interface ButtonProps extends React.ComponentProps<typeof motion.button> {
  children: React.ReactNode;
}

// FIX: Removed React.FC for better type inference and to follow modern React patterns.
export const Button = ({ children, ...props }: ButtonProps) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
      {...props}
    >
      {children}
    </motion.button>
  );
};
