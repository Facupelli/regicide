import type { GameView, PlayerCommand } from '@regicide/protocol';

export type TableProps = {
  view: GameView;
  selectedCardIds: string[];
  onClearSelection: () => void;
  onToggleCard: (cardId: string) => void;
  onAction: (command: PlayerCommand) => void;
  onNewGame: () => void;
  onReturnHome: () => void;
  actionPending: boolean;
  actionsDisabled: boolean;
  actionError: string | null;
};
