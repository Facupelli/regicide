import { HowToPlay } from '../game/HowToPlay.tsx';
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
  return (
    <main className="flex h-full flex-col overflow-y-auto bg-panel text-card">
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
        <p className="mt-[clamp(10px,8dvh-36px,30px)] mb-[clamp(10px,6dvh-24px,24px)] text-center text-[15px] leading-5 text-muted-foreground">
          Joining friends? Open their invite link.
        </p>
      </div>
      <footer className="mx-5 mt-auto border-t border-[#403d37] py-[clamp(6px,6dvh-28px,18px)] text-center font-bold">
        <div className="-mx-5 grid grid-cols-[1fr_1px_1fr] items-center">
          <HowToPlay />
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
    </main>
  );
}
