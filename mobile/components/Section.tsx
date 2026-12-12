import { type CSSProperties, type ReactNode } from "react";

interface SectionProps {
  title?: ReactNode;
  /** タイトル右側の操作（テキストボタンなど） */
  action?: ReactNode;
  children?: ReactNode;
  /** 本文の余白をなくす（List を直接入れる場合など） */
  disablePadding?: boolean;
}

const styles = {
  root: {
    width: "100%",
    background: "var(--mui-palette-background-paper)",
    borderRadius: 4,
    boxShadow: "var(--mui-shadows-1)",
    boxSizing: "border-box",
    overflow: "hidden",
  } satisfies CSSProperties,
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 48,
    padding: "8px 8px 0 16px",
  } satisfies CSSProperties,
  title: {
    margin: 0,
    fontSize: "1rem",
    fontWeight: 500,
    color: "var(--mui-palette-text-primary)",
  } satisfies CSSProperties,
};

/** MUI Card（CardHeader + CardContent）準拠の面。画面内のまとまりに使う */
export function Section({ title, action, children, disablePadding = false }: SectionProps) {
  return (
    <section style={styles.root}>
      {(title != null || action != null) && (
        <div style={styles.header}>
          <h2 style={styles.title}>{title}</h2>
          {action}
        </div>
      )}
      <div style={{ padding: disablePadding ? 0 : 16 }}>{children}</div>
    </section>
  );
}
