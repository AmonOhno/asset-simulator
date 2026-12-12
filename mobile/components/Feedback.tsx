import { createContext, useCallback, useContext, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Dialog } from "./Dialog";
import { CommonButton } from "./CommonButton";

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  /** 削除など取り消せない操作は確定ボタンを error 色にする */
  destructive?: boolean;
}

interface FeedbackApi {
  /** 画面下部に一時的なメッセージ（MUI Snackbar）を出す */
  notify: (message: string) => void;
  /** 確認ダイアログを出し、確定なら true を返す（window.confirm の置き換え） */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackApi | null>(null);

const snackbarStyle: CSSProperties = {
  position: "fixed",
  left: 16,
  right: 16,
  // 下部タブバーと FAB の上に出す
  bottom: "calc(56px + 80px + env(safe-area-inset-bottom, 0px))",
  zIndex: 1400,
  margin: "0 auto",
  maxWidth: 560,
  minHeight: 48,
  padding: "6px 16px",
  display: "flex",
  alignItems: "center",
  borderRadius: 4,
  background: "#323232",
  color: "#fff",
  fontSize: "0.875rem",
  lineHeight: 1.43,
  boxShadow: "var(--mui-shadows-6)",
  boxSizing: "border-box",
};

const SNACKBAR_DURATION_MS = 4000;

/** notify / confirm を子孫に提供する。App 全体をこれで包む */
export function FeedbackProvider({ children }: { children?: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);

  const notify = useCallback((next: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setMessage(next);
    timerRef.current = setTimeout(() => setMessage(null), SNACKBAR_DURATION_MS);
  }, []);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setConfirmState({ ...options, resolve })),
    []
  );

  const closeConfirm = (ok: boolean) => {
    confirmState?.resolve(ok);
    setConfirmState(null);
  };

  return (
    <FeedbackContext.Provider value={{ notify, confirm }}>
      {children}
      {message && (
        <div role="status" aria-live="polite" style={snackbarStyle}>
          {message}
        </div>
      )}
      <Dialog isOpen={confirmState != null} onClose={() => closeConfirm(false)} title={confirmState?.title} fullScreen={false}>
        {confirmState?.message && (
          <p style={{ margin: "0 0 20px", fontSize: "1rem", color: "var(--mui-palette-text-secondary)" }}>{confirmState.message}</p>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <CommonButton label="キャンセル" colorVariant="text" sizeVariant="S" onClick={() => closeConfirm(false)} />
          <CommonButton
            label={confirmState?.confirmLabel ?? "OK"}
            colorVariant={confirmState?.destructive ? "danger" : "text"}
            sizeVariant="S"
            onClick={() => closeConfirm(true)}
          />
        </div>
      </Dialog>
    </FeedbackContext.Provider>
  );
}

/** FeedbackProvider 配下で notify / confirm を使う。Provider 外（Storybook 単体等）ではブラウザ標準に退避する */
export function useFeedback(): FeedbackApi {
  const api = useContext(FeedbackContext);
  if (api) return api;
  return {
    notify: (m) => window.alert(m),
    confirm: async (o) => window.confirm(o.message ? `${o.title}\n${o.message}` : o.title),
  };
}
