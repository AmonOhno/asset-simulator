import { type CSSProperties, type ReactNode } from "react";

interface TopAppBarProps {
  title: string;
  /** 右端に置く操作（OverflowMenu など） */
  actions?: ReactNode;
}

const styles = {
  root: {
    flexShrink: 0,
    paddingTop: "env(safe-area-inset-top, 0px)",
    background: "var(--mui-palette-primary-main)",
    color: "var(--mui-palette-primary-contrastText)",
    boxShadow: "var(--mui-shadows-4)",
    position: "relative",
    zIndex: 2,
  } satisfies CSSProperties,
  toolbar: {
    height: 56,
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "0 16px",
  } satisfies CSSProperties,
  title: {
    flex: 1,
    minWidth: 0,
    margin: 0,
    fontSize: "1.25rem",
    fontWeight: 500,
    letterSpacing: "0.0075em",
    color: "inherit",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  } satisfies CSSProperties,
};

/** MUI AppBar（color="primary"）+ Toolbar 準拠のトップアプリバー。タイトルは現在の画面名 */
export function TopAppBar({ title, actions }: TopAppBarProps) {
  return (
    <header style={styles.root}>
      <div style={styles.toolbar}>
        <h1 style={styles.title}>{title}</h1>
        {actions}
      </div>
    </header>
  );
}
