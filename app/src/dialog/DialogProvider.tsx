import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AskOptions } from './AskOptions.js';
import { type Ask, DialogContext } from './DialogContext.js';
import type { OpenDialog } from './OpenDialog.js';

const styleClass = { primary: '', danger: ' danger-solid', secondary: ' secondary' } as const;

export function DialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<OpenDialog | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const ask = useCallback<Ask>((options) => new Promise((resolve) => {
    setOpen({ options: options as AskOptions<unknown>, resolve: resolve as (value: unknown) => void });
  }), []);

  useEffect(() => {
    if (open !== null && dialog.current !== null && !dialog.current.open) dialog.current.showModal();
  }, [open]);

  const finish = (value: unknown) => {
    open?.resolve(value);
    dialog.current?.close();
    setOpen(null);
  };

  return (
    <DialogContext.Provider value={ask}>
      {children}
      {open !== null && (
        <dialog
          ref={dialog}
          className="modal"
          aria-labelledby="modal-title"
          onCancel={(e) => { e.preventDefault(); finish(null); }}
          onClick={(e) => { if (e.target === e.currentTarget) finish(null); }}
        >
          <div className="modal-body stack">
            <h2 id="modal-title">{open.options.title}</h2>
            {open.options.message !== undefined && <p>{open.options.message}</p>}
            <div className="modal-actions">
              {open.options.choices.map((choice, i) => (
                <button key={choice.label} type="button" autoFocus={i === 0} className={`button${styleClass[choice.style ?? 'primary']}`} onClick={() => finish(choice.value)}>
                  {choice.label}
                </button>
              ))}
              <button type="button" className="button quiet" onClick={() => finish(null)}>{open.options.cancelLabel ?? 'Cancel'}</button>
            </div>
          </div>
        </dialog>
      )}
    </DialogContext.Provider>
  );
}
