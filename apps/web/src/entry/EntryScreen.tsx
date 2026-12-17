import type { ReactNode } from 'react';
import { HowToPlay } from '../game/HowToPlay.tsx';
import { AboutCredits } from './AboutCredits.tsx';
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
        <div className="grid grid-cols-3 items-stretch text-sm [&>button]:cursor-pointer">
          <HowToPlay
            trigger={
              <FooterLabel label="How to play">
                <path d="M12 5v15m0-15C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Z" />
              </FooterLabel>
            }
          />
          <button
            type="button"
            className="min-h-11 disabled:opacity-50"
            onClick={onOpenAiSettings}
            disabled={loading}
          >
            <FooterLabel label="AI settings">
              <path d="M3 6h4m6 0h8M3 17h9m6 0h3" />
              <circle cx="10" cy="6" r="3" />
              <circle cx="15" cy="17" r="3" />
            </FooterLabel>
          </button>
          <AboutCredits
            trigger={
              <FooterLabel label="About & Credits">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 7v.1M10 11h2v6m-2 0h4" />
              </FooterLabel>
            }
          />
        </div>
        {aiSummary && <p className="mt-2 text-sm font-normal text-muted-foreground">{aiSummary}</p>}
      </footer>
    </main>
  );
}

function FooterLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex flex-col items-center gap-2 px-1 py-1 leading-tight">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-6 text-muted-foreground"
      >
        {children}
      </svg>
      {label}
    </span>
  );
}
