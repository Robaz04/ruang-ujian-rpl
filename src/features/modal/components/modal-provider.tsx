"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";

type ConfirmOptions = {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
};

type AlertOptions = {
  title: string;
  message: ReactNode;
  okLabel?: string;
  actionLabel?: string;
  actionHref?: string;
};

type PromiseHandle = {
  resolve: (value: boolean) => void;
  options: ConfirmOptions;
  kind: "confirm";
};

type AlertHandle = {
  resolve: () => void;
  options: AlertOptions;
  kind: "alert";
};

type OpenHandle = PromiseHandle | AlertHandle;
type ModalContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<void>;
};

const ModalContext = createContext<ModalContextValue | null>(null);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<OpenHandle | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => setOpen({ kind: "confirm", options, resolve }));
  }, []);

  const alert = useCallback((options: AlertOptions) => {
    return new Promise<void>((resolve) => setOpen({ kind: "alert", options, resolve }));
  }, []);

  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (open.kind === "confirm") open.resolve(false);
        else open.resolve();
        setOpen(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <ModalContext.Provider value={{ confirm, alert }}>
      {children}
      {open && (
        <div className="app-modal" role="dialog" aria-modal="true">
          <div className="app-modal__backdrop" onClick={() => close()} />
          <div className={`app-modal__panel${open.kind === "alert" && open.options.actionHref ? " app-modal__panel--action-alert" : ""}`}>
            {open.kind === "alert" && open.options.actionHref && (
              <button
                type="button"
                className="app-modal__close"
                aria-label="Tutup pengingat"
                onClick={() => { open.resolve(); setOpen(null); }}
              >
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
            <h2 className="app-modal__title">{open.options.title}</h2>
            <div className="app-modal__body">{open.options.message}</div>
            <div className="app-modal__actions">
              {open.kind === "confirm" ? (
                <>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => { open.resolve(false); setOpen(null); }}
                  >
                    {open.options.cancelLabel ?? "Batal"}
                  </button>
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => { open.resolve(true); setOpen(null); }}
                  >
                    {open.options.confirmLabel ?? "Lanjutkan"}
                  </button>
                </>
              ) : (
                open.options.actionLabel && open.options.actionHref ? (
                  <a className="button button--primary app-modal__action-link" href={open.options.actionHref} onClick={() => { open.resolve(); setOpen(null); }}>
                    {open.options.actionLabel}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => { open.resolve(); setOpen(null); }}
                  >
                    {open.options.okLabel ?? "OK"}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) throw new Error("useModal must be used within ModalProvider");
  return context;
}
