import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const HEX = {
  bg: '#05070A',
  accent: '#00F2FE',
  debt: '#7367F0',
  alt: '#32CC6D',
  expense: '#FF4D4D',
  textDim: '#8E9AAF',
  eqSource: '#00C8FF',
  dbSource: '#9B59B6',
  altSource: '#2ECC71',
  taxBar: '#FF6B35',
  optimized: '#00FF88',
};
