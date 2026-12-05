import { type CSSProperties } from "react";

interface PanelButtonProps {
  title: string;
  value: string | number;
  onClick: () => void;
  subText?: string;
}

const styles = {
  container: {
    width: "100%",
    maxWidth: 358,
    borderRadius: 20,
    border: "1px solid var(--mui-palette-divider)",
    background: "var(--mui-palette-background-paper)",
    padding: "24px 20px",
    textAlign: "left",
    cursor: "pointer",
    boxShadow: "var(--mui-shadows-1)",
    transition: "all 0.2s ease",
  } satisfies CSSProperties,
  title: {
    fontSize: 14,
    color: "var(--mui-palette-text-secondary)",
    marginBottom: 10,
  } satisfies CSSProperties,
  value: {
    fontSize: 36,
    fontWeight: 800,
    color: "var(--mui-palette-text-primary)",
  } satisfies CSSProperties,
  subText: {
    marginTop: 8,
    fontSize: 12,
    color: "var(--mui-palette-text-disabled)",
  } satisfies CSSProperties,
  action: {
    marginTop: 8,
    color: "var(--mui-palette-primary-main)",
    fontWeight: 700,
  } satisfies CSSProperties,
};

export function PanelButton({ title, value, onClick, subText }: PanelButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={styles.container}
    >
      <div style={styles.title}>{title}</div>
      <div style={styles.value}>{value}</div>
      {subText && <div style={styles.subText}>{subText}</div>}
    </button>
  );
}