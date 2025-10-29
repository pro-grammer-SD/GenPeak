import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export const CustomCursor = () => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPointer, setIsPointer] = useState(false);
  const [isText, setIsText] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement;
      if (target.closest('[data-cursor-pointer]')) {
        setIsPointer(true);
      } else {
        setIsPointer(false);
      }
      if (target.closest('[data-cursor-text]')) {
        setIsText(true);
      } else {
        setIsText(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);
  
  const variants = {
    default: {
      height: 32,
      width: 32,
      backgroundColor: 'hsl(var(--primary))',
      mixBlendMode: 'difference',
    },
    pointer: {
      height: 48,
      width: 48,
      backgroundColor: 'hsl(var(--foreground))',
      mixBlendMode: 'difference',
    },
    text: {
        height: 48,
        width: 4,
        borderRadius: '2px',
        backgroundColor: 'hsl(var(--primary))',
        mixBlendMode: 'difference',
    }
  };

  return (
    <motion.div
      className="fixed top-0 left-0 rounded-full pointer-events-none z-[9999]"
      style={{
        translateX: position.x - 16,
        translateY: position.y - 16,
      }}
      variants={variants}
      animate={isPointer ? 'pointer' : isText ? 'text' : 'default'}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    />
  );
};
