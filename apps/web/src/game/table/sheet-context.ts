import { createContext } from 'react';
import type { Card } from '@regicide/protocol';

export const InspectCard = createContext<((card: Card) => void) | null>(null);
export const TurnNotice = createContext('');
