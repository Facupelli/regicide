import type { GameView, PlayerCommand } from '@regicide/protocol';

import type { PublicHistory } from '../../game-session/public-history.ts';

export type TableProps = {
  view: GameView;
  viewVersion: string;
  selectedCardIds: string[];
  onClearSelection: () => void;
  onToggleCard: (cardId: string) => void;
  onAction: (command: PlayerCommand) => void;
  history: PublicHistory;
  onStartSolo: (name: string) => void;
  onReturnHome: () => void;
  onEndCoop: (() => Promise<void>) | undefined;
  actionPending: boolean;
  actionsDisabled: boolean;
  actionError: string | null;
};
