import type { GameView, PlayerCommand } from '@regicide/protocol';

export type TableProps = {
  view: GameView;
  viewVersion: string;
  selectedCardIds: string[];
  onClearSelection: () => void;
  onToggleCard: (cardId: string) => void;
  onAction: (command: PlayerCommand) => void;
  onReturnHome: () => void;
  actionPending: boolean;
  actionsDisabled: boolean;
  actionError: string | null;
};
