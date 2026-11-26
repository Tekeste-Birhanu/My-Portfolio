import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FocusEvent, PointerEvent, ReactNode } from "react";
import { AdminIcon } from "./admin/admin-icon.tsx";

type ToastKind = "success" | "error";
type ToastItem = { id: number; kind: ToastKind; message: string };
type ToastContextValue = { toast: (kind: ToastKind, message: string) => void };
type ConfirmContextValue = {
  confirm: (message: string, confirmLabel?: string) => Promise<boolean>;
};

const ToastContext = createContext<ToastContextValue | null>(null);
const ConfirmContext = createContext<ConfirmContextValue | null>(null);
let nextToastId = 0;

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: () => void;
}) {
  const timer = useRef<number | undefined>(undefined);
  const startedAt = useRef(0);
  const remaining = useRef(item.kind === "success" ? 3000 : 6000);
  const paused = useRef(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  const startTimer = () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    startedAt.current = Date.now();
    timer.current = window.setTimeout(
      () => dismiss.current(),
      remaining.current,
    );
  };
  const pauseTimer = () => {
    if (paused.current) return;
    paused.current = true;
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      remaining.current = Math.max(
        0,
        remaining.current - (Date.now() - startedAt.current),
      );
    }
  };
  const resumeTimer = () => {
    if (!paused.current) return;
    paused.current = false;
    startTimer();
  };

  useEffect(() => {
    if (!paused.current) startTimer();
    return () => {
      if (timer.current !== undefined) window.clearTimeout(timer.current);
    };
  }, []);

  const handlePointerEnter = (_event: PointerEvent<HTMLDivElement>) => {
    hovered.current = true;
    pauseTimer();
  };
  const handlePointerLeave = (_event: PointerEvent<HTMLDivElement>) => {
    hovered.current = false;
    if (!focused.current) resumeTimer();
  };
  const handleFocus = (_event: FocusEvent<HTMLDivElement>) => {
    focused.current = true;
    pauseTimer();
  };
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      focused.current = false;
      if (!hovered.current) resumeTimer();
    }
  };

  return (
    <div
      className={`flex items-start gap-3 rounded-[4px] border bg-surface p-4 text-text shadow-lg ${item.kind === "error" ? "border-error" : "border-success"}`}
      role={item.kind === "error" ? "alert" : "status"}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <p className="m-0 min-w-0 flex-1">{item.message}</p>
      <button
        className="-mt-1 -mr-1 inline-grid h-11 w-11 flex-none place-items-center rounded-[4px] border-0 bg-transparent p-0 text-muted hover:bg-surface-subtle hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        type="button"
        aria-label="Close notification"
        onClick={onDismiss}
      >
        <AdminIcon name="close" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);
  const toast = useCallback((kind: ToastKind, message: string) => {
    setItems((current) => [
      ...current.slice(-2),
      { id: ++nextToastId, kind, message },
    ]);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="fixed top-4 right-4 z-[100] grid w-[min(24rem,calc(100vw_-_2rem))] gap-3 max-[639px]:left-1/2 max-[639px]:right-auto max-[639px]:-translate-x-1/2"
        aria-label="Notifications"
      >
        {items.map((item) => (
          <ToastCard
            key={item.id}
            item={item}
            onDismiss={() => dismiss(item.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider.");
  return context.toast;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<{
    message: string;
    confirmLabel: string;
  } | null>(null);
  const dialog = useRef<HTMLDialogElement | null>(null);
  const cancelButton = useRef<HTMLButtonElement | null>(null);
  const resolveRequest = useRef<((value: boolean) => void) | null>(null);

  useEffect(() => {
    if (request && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      cancelButton.current?.focus();
    }
    if (!request && dialog.current?.open) dialog.current.close();
  }, [request]);

  const confirm = useCallback(
    (message: string, confirmLabel = "Continue") =>
      new Promise<boolean>((resolve) => {
        resolveRequest.current?.(false);
        resolveRequest.current = resolve;
        setRequest({ message, confirmLabel });
      }),
    [],
  );
  const settle = useCallback((result: boolean) => {
    resolveRequest.current?.(result);
    resolveRequest.current = null;
    setRequest(null);
  }, []);

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <dialog
        ref={dialog}
        className="fixed m-auto w-[min(30rem,calc(100vw_-_2rem))] max-w-none rounded-[4px] border border-border bg-surface p-6 text-text backdrop:bg-[rgb(0_0_0_/_70%)]"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onCancel={(event) => {
          event.preventDefault();
          settle(false);
        }}
      >
        <h2
          className="m-0 mb-3 font-mono text-xl font-semibold"
          id="confirm-dialog-title"
        >
          Confirm action
        </h2>
        <p className="m-0 mb-6" id="confirm-dialog-message">
          {request?.message}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            ref={cancelButton}
            className="min-h-[44px] rounded-[4px] border border-accent bg-transparent px-4 py-2 font-mono text-accent hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => settle(false)}
          >
            Cancel
          </button>
          <button
            className="min-h-[44px] rounded-[4px] border border-accent bg-accent px-4 py-2 font-mono text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => settle(true)}
          >
            {request?.confirmLabel ?? "Continue"}
          </button>
        </div>
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context)
    throw new Error("useConfirm must be used inside ConfirmProvider.");
  return context.confirm;
}
