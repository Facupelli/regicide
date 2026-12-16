import { useState, type FormEvent } from 'react';
import { REQUEST_BUDGET_BOUNDS } from '@regicide/protocol';
import type {
  AgentModelId,
  AgentStatus,
  LobbyView,
  ProfileView,
  UpdateGameAgentSettingsRequest,
} from '@regicide/protocol';
import { agentModels } from '../agents/models.ts';
import { ApiClientError } from '../api-client.ts';
import { playerLabel } from '../game-session/player-label.ts';
import { Button } from '../ui/Button.tsx';

const seatColors = ['bg-[#874928]', 'bg-[#425868]', 'bg-[#74435a]', 'bg-[#466151]'];

function modelName(model: AgentModelId) {
  return agentModels.find(({ id }) => id === model)?.label ?? model;
}

export function LobbyScreen({
  gameId,
  playerId,
  view,
  profileBacked,
  profile,
  pending,
  error,
  onStart,
  agentStatus,
  agentStatusError,
  onRefreshAgentStatus,
  onAddAgent,
  onRemoveAgent,
  onUpdateAgentSettings,
  onOpenAiSettings,
}: {
  gameId: string;
  playerId: string;
  view: LobbyView;
  profileBacked: boolean;
  profile: ProfileView | null;
  pending: boolean;
  error: string | null;
  onStart: () => void;
  agentStatus: AgentStatus | null;
  agentStatusError: string | null;
  onRefreshAgentStatus: () => void;
  onAddAgent: (model: AgentModelId) => Promise<void>;
  onRemoveAgent: (id: string) => Promise<void>;
  onUpdateAgentSettings: (settings: UpdateGameAgentSettingsRequest) => Promise<void>;
  onOpenAiSettings: () => void;
}) {
  const [selectedModel, setSelectedModel] = useState<AgentModelId | null>(null);
  const [slotPending, setSlotPending] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState<string | null>(null);
  const [budgetPending, setBudgetPending] = useState(false);
  const [budgetMessage, setBudgetMessage] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [linkFeedback, setLinkFeedback] = useState<{
    message: string;
    error: boolean;
    showUrl?: boolean;
  } | null>(null);
  const invitationLink = new URL(`/?join=${encodeURIComponent(gameId)}`, window.location.origin)
    .href;
  const isHost = view.hostPlayerId === playerId;
  const host = view.players.find((player) => player.id === view.hostPlayerId);
  const aiPlayers = view.players.filter((player) => player.controller === 'agent');
  const enabled = agentModels.filter(({ id }) => profile?.enabledModels.includes(id));
  const model = enabled.find(({ id }) => id === selectedModel)?.id ?? enabled[0]?.id;
  const canAdd =
    profileBacked && profile?.hasOpenRouterKey && model !== undefined && view.players.length < 4;
  let agentSetup: 'unavailable' | 'configure' | 'full' | 'ready' = 'ready';
  if (view.players.length >= 4) {
    agentSetup = 'full';
  } else if (!profileBacked) {
    agentSetup = 'unavailable';
  } else if (!profile?.hasOpenRouterKey || enabled.length === 0) {
    agentSetup = 'configure';
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(invitationLink);
      setLinkFeedback({ message: 'Link copied.', error: false });
    } catch {
      setLinkFeedback({
        message: 'Could not copy link. Select the link below to copy it manually.',
        error: true,
        showUrl: true,
      });
    }
  }

  async function shareLink() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title: 'Join my Zonda game', url: invitationLink });
      setLinkFeedback({ message: 'Link shared.', error: false });
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') {
        return;
      }
      setLinkFeedback({ message: 'Could not share link. Try copying it instead.', error: true });
    }
  }

  async function updateSlot(action: () => Promise<void>) {
    if (slotPending || pending) {
      return;
    }
    setSlotPending(true);
    setSlotError(null);
    try {
      await action();
    } catch (cause) {
      setSlotError(message(cause, 'Could not update AI teammate.'));
    } finally {
      setSlotPending(false);
    }
  }

  async function saveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (budgetPending || pending) {
      return;
    }
    const maxRequests = Number(budgetDraft ?? agentStatus?.maxRequests ?? 50);
    if (
      !Number.isInteger(maxRequests) ||
      maxRequests < REQUEST_BUDGET_BOUNDS.min ||
      maxRequests > REQUEST_BUDGET_BOUNDS.max
    ) {
      setBudgetError(
        `Enter a request budget from ${REQUEST_BUDGET_BOUNDS.min} to ${REQUEST_BUDGET_BOUNDS.max}.`,
      );
      return;
    }
    setBudgetPending(true);
    setBudgetError(null);
    setBudgetMessage(null);
    try {
      await onUpdateAgentSettings({ maxRequests });
      setBudgetDraft(null);
      setBudgetMessage('Request budget updated.');
    } catch (cause) {
      setBudgetError(message(cause, 'Could not update request budget.'));
    } finally {
      setBudgetPending(false);
    }
  }

  return (
    <main className="flex h-full flex-col overflow-y-auto bg-panel text-card">
      <header className="text-center">
        <div className="relative aspect-[390/208] max-h-[clamp(72px,50dvh-210px,208px)] w-full overflow-hidden">
          <img
            alt=""
            src={`${import.meta.env.BASE_URL}zonda/scenes/home.webp`}
            className="absolute top-1/2 w-full -translate-y-[55.64%]"
          />
          <div className="absolute inset-x-0 bottom-0 h-[22%] bg-linear-to-t from-panel to-transparent" />
        </div>
        <h1 className="text-[34px] leading-[44px]">Game lobby</h1>
        <p className="mt-1 text-[15px] leading-[22px] text-muted-foreground">Co-op · 2–4 players</p>
      </header>
      <section className="flex min-h-32 flex-col px-6 pt-[clamp(12px,3dvh,25px)]">
        <h2 className="flex items-baseline justify-between font-sans text-lg leading-6">
          Players <span className="text-base text-muted-foreground">{view.players.length} / 4</span>
        </h2>
        <ol className="mt-3 grid grid-cols-1 overflow-y-auto overscroll-contain gap-[clamp(8px,calc(10dvh-62px),22px)]">
          {seatColors.map((color, index) => {
            const player = view.players[index];
            return (
              <li key={color} className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className={`grid size-[42px] shrink-0 place-items-center rounded-full ${player ? `${color} text-[19px] font-bold` : 'border border-dashed border-[#947f69] text-muted-foreground'}`}
                >
                  {player ? Array.from(player.name)[0]?.toUpperCase() : index + 1}
                </span>
                {player ? (
                  <>
                    <span className="flex min-w-0 flex-1 text-[17px] font-bold">
                      <bdi
                        className="truncate"
                        title={
                          player.controller === 'agent'
                            ? `${player.name} - ${modelName(player.model)}`
                            : player.name
                        }
                      >
                        {player.name}
                      </bdi>
                      {player.id === playerId && <span className="ml-1 shrink-0">(you)</span>}
                      {player.controller === 'agent' && <span className="ml-1 shrink-0">(AI)</span>}
                    </span>
                    {player.id === view.hostPlayerId && (
                      <span className="rounded-md bg-[#493429] px-2.5 py-1 text-xs font-bold text-primary">
                        HOST
                      </span>
                    )}
                    {isHost && player.controller === 'agent' && (
                      <button
                        type="button"
                        className="min-h-11 text-danger underline disabled:opacity-50"
                        disabled={slotPending || pending}
                        onClick={() => void updateSlot(() => onRemoveAgent(player.id))}
                        aria-label={`Remove ${playerLabel(player)}`}
                      >
                        Remove
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-[#b6a391]">Open seat</span>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      <div className="mt-auto shrink-0 px-6 pt-[clamp(14px,3.44dvh,29px)] pb-[clamp(16px,4dvh,34px)]">
        {isHost && (
          <section aria-label="Invitation link">
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                className="flex min-h-[50px] grow items-center justify-center gap-2 text-base"
                onClick={() => void copyLink()}
              >
                <svg
                  aria-hidden="true"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M9 8 4 13a5 5 0 0 0 7 7l4-4M15 16l5-5a5 5 0 0 0-7-7L9 8M8 16l8-8" />
                </svg>
                Copy invite link
              </Button>
              {typeof navigator.share === 'function' && (
                <Button
                  variant="secondary"
                  className="flex min-h-[50px] grow items-center justify-center gap-2 text-base"
                  onClick={() => void shareLink()}
                >
                  <svg
                    aria-hidden="true"
                    width="24"
                    height="28"
                    viewBox="0 0 24 28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M2 17v10h20V17M12 21V2M5 9l7-7 7 7" />
                  </svg>
                  Share
                </Button>
              )}
            </div>
            {linkFeedback && (
              <>
                <p
                  role={linkFeedback.error ? 'alert' : 'status'}
                  className={`mt-2 text-sm ${linkFeedback.error ? 'text-danger' : 'text-muted-foreground'}`}
                >
                  {linkFeedback.message}
                </p>
                {linkFeedback.showUrl && (
                  <input
                    aria-label="Invitation URL"
                    type="text"
                    readOnly
                    value={invitationLink}
                    onFocus={(event) => event.currentTarget.select()}
                    className="mt-2 w-full min-w-0 rounded-lg border border-border bg-background p-3 font-mono text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card-selected"
                  />
                )}
              </>
            )}
          </section>
        )}
        {isHost && (
          <>
            <details className="mt-[clamp(8px,2.37dvh,20px)] max-h-[27dvh] overflow-y-auto">
              <summary className="grid min-h-11 cursor-pointer list-none place-items-center rounded-lg font-bold">
                {agentSetup === 'full' ? 'AI teammates' : '+ Add AI teammate'}
              </summary>
              {agentSetup === 'unavailable' && (
                <p className="mt-2 text-sm text-muted-foreground">
                  AI teammate setup is unavailable for this game in this tab. Existing AI teammates
                  can still be managed with your player session.
                </p>
              )}
              {agentSetup === 'configure' && (
                <div className="mt-2 text-sm text-muted-foreground">
                  <p>Configure an OpenRouter key and enable a model to add AI teammates.</p>
                  <button
                    type="button"
                    onClick={onOpenAiSettings}
                    className="mt-2 min-h-10 rounded text-card-selected underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card-selected"
                  >
                    Open AI Settings
                  </button>
                </div>
              )}
              {agentSetup === 'full' && (
                <p className="mt-2 text-sm text-muted-foreground">The lobby is full (4/4).</p>
              )}
              {agentSetup === 'ready' && (
                <div className="mt-3 space-y-3">
                  {enabled.length === 1 ? (
                    <p className="text-sm text-muted-foreground">Model: {enabled[0]?.label}</p>
                  ) : (
                    <label htmlFor="teammate-model" className="block text-sm font-medium">
                      Model
                      <select
                        id="teammate-model"
                        value={model}
                        onChange={(event) => setSelectedModel(event.target.value as AgentModelId)}
                        disabled={slotPending || pending}
                        className="mt-2 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card-selected"
                      >
                        {enabled.map(({ id, label }) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <Button
                    className="w-full"
                    disabled={!canAdd || pending || slotPending}
                    onClick={() => void updateSlot(() => onAddAgent(model!))}
                  >
                    {slotPending ? 'Adding...' : '+ Add AI teammate'}
                  </Button>
                </div>
              )}
            </details>
            {slotError && (
              <p role="alert" className="mt-2 text-sm text-danger">
                {slotError}
              </p>
            )}
            {aiPlayers.length > 0 && (
              <section
                className="mt-5 border-t border-border pt-5"
                aria-label="Shared request budget"
              >
                <h2 className="text-lg font-semibold">Shared request budget</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Combined limit for all AI teammates, not an exact monetary spending limit.
                </p>
                <form
                  onSubmit={(event) => void saveBudget(event)}
                  className="mt-3 flex flex-col gap-3"
                >
                  <label
                    htmlFor="lobby-agent-budget"
                    className="min-w-0 flex-1 text-sm font-medium"
                  >
                    Maximum requests ({REQUEST_BUDGET_BOUNDS.min}–{REQUEST_BUDGET_BOUNDS.max})
                    <input
                      id="lobby-agent-budget"
                      type="number"
                      min={REQUEST_BUDGET_BOUNDS.min}
                      max={REQUEST_BUDGET_BOUNDS.max}
                      step={1}
                      required
                      value={budgetDraft ?? agentStatus?.maxRequests ?? 50}
                      onChange={(event) => setBudgetDraft(event.target.value)}
                      disabled={pending || budgetPending}
                      className="mt-2 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card-selected"
                    />
                  </label>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={pending || budgetPending || agentStatus === null}
                  >
                    Save budget
                  </Button>
                </form>
                {agentStatusError && (
                  <p role="alert" className="mt-2 text-sm text-danger">
                    {agentStatusError}{' '}
                    <button type="button" onClick={onRefreshAgentStatus} className="underline">
                      Try again
                    </button>
                  </p>
                )}
                {budgetError && (
                  <p role="alert" className="mt-2 text-sm text-danger">
                    {budgetError}
                  </p>
                )}
                {budgetMessage && (
                  <p role="status" className="mt-2 text-sm text-muted-foreground">
                    {budgetMessage}
                  </p>
                )}
              </section>
            )}
          </>
        )}
        {isHost ? (
          <div className="mt-[clamp(12px,4dvh,34px)] flex flex-col gap-3">
            {aiPlayers.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Starting can initiate billable requests using the host's OpenRouter key.
              </p>
            )}
            <Button
              className="w-full"
              disabled={pending || slotPending || budgetPending}
              onClick={onStart}
            >
              {pending ? 'Please wait...' : 'Start game'}
            </Button>
          </div>
        ) : (
          <div
            role="status"
            className="border-t border-white/15 pt-[clamp(20px,20dvh-94px,69px)] pb-[min(4dvh,40px)] text-center"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-5 size-1.5 rounded-full bg-[#be714a] shadow-[-12px_0_#ff9058,12px_0_#784b36]"
            />
            <h2 className="text-2xl">
              Waiting for <bdi>{host?.name ?? 'the host'}</bdi>
            </h2>
            <p className="mt-2 text-[15px] text-muted-foreground">The host will start the game.</p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}

function message(cause: unknown, fallback: string): string {
  return cause instanceof ApiClientError ? `${cause.message} (${cause.code})` : fallback;
}
