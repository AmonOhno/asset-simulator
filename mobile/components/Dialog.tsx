import { type CSSProperties, type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./IconButton";
import { materialIconPaths } from "./icons";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  /**
   * true（既定）: MUI の Full-screen dialog（モバイルの入力画面）。上部に × とタイトル
   * false: 中央に表示する通常のダイアログ
   */
  fullScreen?: boolean;
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "var(--mui-palette-backdrop)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    zIndex: 1300,
  } satisfies CSSProperties,
  panel: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "90dvh",
    overflowY: "auto",
    borderRadius: 4,
    background: "var(--mui-palette-background-paper)",
    boxShadow: "var(--mui-shadows-24)",
    boxSizing: "border-box",
  } satisfies CSSProperties,
  fullScreen: {
    position: "fixed",
    inset: 0,
    zIndex: 1300,
    display: "flex",
    flexDirection: "column",
    background: "var(--mui-palette-background-paper)",
  } satisfies CSSProperties,
  appBar: {
    flexShrink: 0,
    paddingTop: "env(safe-area-inset-top, 0px)",
    background: "var(--mui-palette-primary-main)",
    color: "var(--mui-palette-primary-contrastText)",
    boxShadow: "var(--mui-shadows-4)",
  } satisfies CSSProperties,
  toolbar: {
    height: 56,
    display: "flex",
    alignItems: "center",
    gap: 16,
    padding: "0 16px",
  } satisfies CSSProperties,
  appBarTitle: {
    margin: 0,
    flex: 1,
    minWidth: 0,
    fontSize: "1.25rem",
    fontWeight: 500,
    color: "inherit",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  } satisfies CSSProperties,
  fullScreenBody: {
    flex: 1,
    overflowY: "auto",
    padding: "24px 16px calc(24px + env(safe-area-inset-bottom, 0px))",
  } satisfies CSSProperties,
  header: {
    padding: "16px 24px",
  } satisfies CSSProperties,
  title: {
    fontSize: "1.25rem",
    fontWeight: 500,
    color: "var(--mui-palette-text-primary)",
    margin: 0,
  } satisfies CSSProperties,
  body: {
    padding: "0 24px 20px",
  } satisfies CSSProperties,
};

export function Dialog({ isOpen, onClose, title, children, fullScreen = true }: DialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  if (fullScreen) {
    return createPortal(
      <div style={styles.fullScreen} role="dialog" aria-modal="true" aria-label={title}>
        <div style={styles.appBar}>
          <div style={styles.toolbar}>
            <IconButton icon={materialIconPaths.close} label="閉じる" edge="start" onClick={onClose} />
            <h2 style={styles.appBarTitle}>{title}</h2>
          </div>
        </div>
        <div style={styles.fullScreenBody}>{children}</div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div style={styles.overlay} onClick={onClose} role="presentation">
      <div
        style={styles.panel}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {title && (
          <div style={styles.header}>
            <h2 style={styles.title}>{title}</h2>
          </div>
        )}
        <div style={styles.body}>{children}</div>
      </div>
    </div>,
    document.body
  );
}
