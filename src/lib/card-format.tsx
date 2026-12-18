import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type CardFormat = 'square' | 'video';
const STORAGE_KEY = 'fg-card-format';

export function normalizeCardFormat(value: string | null): CardFormat {
  return value === 'video' ? 'video' : 'square';
}

const CardFormatContext = createContext<{ format: CardFormat; setFormat: (format: CardFormat) => void }>({
  format: 'square',
  setFormat: () => {},
});

export function CardFormatProvider({ children }: { children: ReactNode }) {
  const [format, setFormatState] = useState<CardFormat>('square');
  useEffect(() => {
    setFormatState(normalizeCardFormat(localStorage.getItem(STORAGE_KEY)));
  }, []);
  const setFormat = useCallback((next: CardFormat) => {
    setFormatState(next);
    localStorage.setItem(STORAGE_KEY, next);
  }, []);
  return <CardFormatContext.Provider value={{ format, setFormat }}>{children}</CardFormatContext.Provider>;
}

export function useCardFormat() {
  return useContext(CardFormatContext);
}
