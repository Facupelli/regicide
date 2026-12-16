import { useRef, type ReactNode } from 'react';

export function TableSheet({
  title,
  trigger,
  children,
  footer,
}: {
  title: string;
  trigger: ReactNode;
  children: ReactNode;
  footer?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="min-h-11 min-w-11"
        onClick={() => dialog.current?.showModal()}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        closedby="any"
        className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-[24px] bg-[#302923] px-[22px] pb-[max(24px,env(safe-area-inset-bottom))] text-left text-base font-normal text-foreground backdrop:bg-black/60 open:flex"
      >
        <div className="mx-auto mt-3 h-1 w-11 shrink-0 rounded-full bg-border" />
        <header className="my-3 flex shrink-0 items-center justify-between">
          <h2 className="font-display text-[26px]">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="grid size-11 place-items-center rounded-full bg-muted text-2xl"
          >
            ×
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain">{children}</div>
        {footer && (
          <button
            className="mt-4 min-h-[54px] shrink-0 rounded-xl bg-muted font-bold"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            {footer}
          </button>
        )}
      </dialog>
    </>
  );
}
