import { useRef } from 'react';
import { NicknameForm } from './NicknameForm.tsx';
import { Wordmark } from './Wordmark.tsx';

export function EntryScreen({
  loading,
  error,
  onCreateCoop,
  onStartSolo,
  onOpenAiSettings,
  aiSummary,
}: {
  loading: boolean;
  error: string | null;
  onCreateCoop: (name: string) => void;
  onStartSolo: (name: string) => void;
  onOpenAiSettings: () => void;
  aiSummary: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <main className="flex min-h-(--screen-height) flex-col bg-panel text-card">
      <Wordmark />
      <div className="px-6 pt-[clamp(16px,calc(50dvh-392px),30px)]">
        <NicknameForm
          pending={loading}
          action="Create co-op game"
          onSubmit={onCreateCoop}
          onSolo={onStartSolo}
        >
          {loading && (
            <p role="status" className="mt-3">
              Loading game...
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-danger">
              {error}
            </p>
          )}
        </NicknameForm>
        <p className="mt-[30px] mb-6 text-center text-[15px] leading-5 text-muted-foreground">
          Joining friends? Open their invite link.
        </p>
      </div>
      <footer className="mx-5 mt-auto border-t border-[#403d37] pt-[18px] pb-[33px] text-center font-bold">
        <div className="-mx-5 grid grid-cols-[1fr_1px_1fr] items-center">
          <button className="min-h-11 cursor-pointer" onClick={() => dialog.current?.showModal()}>
            How to play
          </button>
          <span className="h-6 bg-[#625247]" />
          <button
            className="min-h-11 cursor-pointer disabled:opacity-50"
            onClick={onOpenAiSettings}
            disabled={loading}
          >
            AI settings
          </button>
        </div>
        {aiSummary && <p className="mt-2 text-sm font-normal text-muted-foreground">{aiSummary}</p>}
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="rules-title"
        className="m-auto w-full max-w-[480px] rounded-2xl bg-panel text-card backdrop:bg-black/70"
      >
        <form
          method="dialog"
          className="sticky top-0 flex items-center justify-between bg-header px-5 py-2"
        >
          <h2 id="rules-title" className="text-2xl">
            How to play
          </h2>
          <button className="min-h-11 cursor-pointer font-bold">Close</button>
        </form>
        <div className="space-y-4 p-5">
          <p>Defeat all 12 enemies together. If anyone cannot cover an attack, everyone loses.</p>
          <h3 className="text-xl">Play a card</h3>
          <p>
            Attack for its value. You can combine matching numbers up to a total of 10, or pair a
            card with an Animal Companion worth 1.
          </p>
          <h3 className="text-xl">Apply its suit</h3>
          <p>
            Hearts return discarded cards to the Tavern. Diamonds draw cards. Clubs double damage.
            Spades reduce enemy attack. The enemy blocks its own suit.
          </p>
          <h3 className="text-xl">Resolve the attack</h3>
          <p>
            If the enemy falls, play again. Deal exactly its remaining health to put it on top of
            the Tavern deck.
          </p>
          <p>
            Otherwise, discard cards worth at least the remaining attack. Yielding skips your
            attack, not the enemy’s.
          </p>
        </div>
      </dialog>
    </main>
  );
}
