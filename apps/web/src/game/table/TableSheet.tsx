import { useContext, useEffect, useRef, type ReactNode, type RefObject } from 'react';

import { TurnNotice } from './sheet-context.ts';

export function TableSheet({
  title,
  trigger,
  dialogRef,
  onClose,
  children,
  footer,
  footerActions,
}: {
  title: string;
  trigger?: ReactNode;
  onClose?: () => void;
  dialogRef?: RefObject<HTMLDialogElement | null>;
  children: ReactNode;
  footer?: string;
  footerActions?: ReactNode;
}) {
  const internal = useRef<HTMLDialogElement>(null);
  const dialog = dialogRef ?? internal;
  const notice = useContext(TurnNotice);
  const start = useRef<number | null>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const body = content.current;
    if (!body) {
      return;
    }
    const observer = new ResizeObserver(() => {
      const focused = document.activeElement;
      if (focused && body.contains(focused) && focused.closest('dialog') === dialog.current) {
        focused.scrollIntoView({ block: 'nearest' });
      }
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, [dialog]);
  return (
    <>
      {trigger && (
        <button
          type="button"
          aria-haspopup="dialog"
          className="min-h-11 min-w-11"
          onClick={() => dialog.current?.showModal()}
        >
          {trigger}
        </button>
      )}
      <dialog
        ref={dialog}
        aria-label={title}
        closedby="any"
        onClose={onClose}
        className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-[24px] bg-[#302923] px-[22px] pb-[max(24px,env(safe-area-inset-bottom))] text-left text-base font-normal text-foreground backdrop:bg-black/60 open:flex"
      >
        <span role="status" className="sr-only">
          {notice}
        </span>
        <div
          aria-hidden="true"
          className="shrink-0 touch-none pt-3 pb-2 -mb-2"
          onPointerDown={(event) => {
            start.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={(event) => {
            if (start.current !== null && event.clientY - start.current > 50) {
              dialog.current?.close();
            }
            start.current = null;
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
        >
          <div className="mx-auto h-1 w-11 rounded-full bg-border" />
        </div>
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
        <div ref={content} className="overflow-y-auto overscroll-contain">
          {children}
        </div>
        {footer && (
          <button
            className="mt-4 min-h-[54px] shrink-0 rounded-xl bg-muted font-bold"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            {footer}
          </button>
        )}
        {footerActions}
      </dialog>
    </>
  );
}
