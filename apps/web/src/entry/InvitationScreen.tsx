import { Button } from '../ui/Button.tsx';
import { NicknameForm } from './NicknameForm.tsx';
import { Wordmark } from './Wordmark.tsx';

export function InvitationScreen({
  error,
  onBack,
  onJoin,
  onResume,
  onRetry,
  pending = false,
  message = 'Joining game...',
}: {
  error: string | null;
  onBack: () => void;
  onJoin?: ((name: string) => void) | undefined;
  onResume?: (() => void) | undefined;
  onRetry?: (() => void) | undefined;
  pending?: boolean;
  message?: string | undefined;
}) {
  const alert = error && (
    <p role="alert" className="mt-3 text-danger">
      {error}
    </p>
  );
  return (
    <main className="flex h-full flex-col overflow-y-auto bg-panel text-card">
      <Wordmark />
      <section className="px-6 py-[clamp(12px,7dvh-28px,28px)]">
        {onJoin && (
          <>
            <h2 className="text-center text-[32px] leading-10">Join a co-op game</h2>
            <p className="mt-2 mb-[clamp(12px,10dvh-44px,40px)] text-center text-muted-foreground">
              Choose a name for the table.
            </p>
            <NicknameForm
              pending={pending}
              action={pending ? 'Joining game...' : 'Join game'}
              onSubmit={onJoin}
            >
              {onResume && (
                <p className="mt-4 font-bold text-primary">
                  Joining this invitation will replace the saved game in this tab.
                </p>
              )}
              {alert}
            </NicknameForm>
          </>
        )}
        {!onJoin && error && (
          <>
            {alert}
            {onRetry && (
              <Button className="mt-6 w-full" onClick={onRetry}>
                Try again
              </Button>
            )}
          </>
        )}
        {!onJoin && !error && (
          <p role="status" className="text-center text-muted-foreground">
            {message}
          </p>
        )}
        {(onJoin || error) && (
          <button
            className="mt-5 min-h-11 w-full cursor-pointer font-bold disabled:opacity-50"
            onClick={onResume ?? onBack}
            disabled={pending}
          >
            {onResume ? 'Resume current game' : 'Back to home'}
          </button>
        )}
      </section>
    </main>
  );
}
