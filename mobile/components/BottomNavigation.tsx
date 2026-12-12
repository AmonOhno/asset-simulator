import { type CSSProperties, type ReactNode } from "react";

/**
 * MUI の BottomNavigation / BottomNavigationAction に準拠したタブバー。
 * - 高さ 56px・背景は Paper・elevation 3 の影
 * - 各アクションは flex 1（最小 80px / 最大 168px）、アイコン 24px + ラベル
 * - 非選択は text.secondary、選択中は primary.main。ラベルは 12px → 選択時 14px
 * - iOS のホームインジケーター分は safe-area-inset-bottom で余白を取る
 */

export interface BottomNavigationItem<T extends string> {
  value: T;
  label: string;
  icon: ReactNode;
}

interface BottomNavigationProps<T extends string> {
  items: BottomNavigationItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** スクリーンリーダー向けのナビゲーション名 */
  ariaLabel?: string;
}

const easing = "cubic-bezier(0.4, 0, 0.2, 1)";

const styles = {
  root: {
    flexShrink: 0,
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    height: "calc(56px + env(safe-area-inset-bottom, 0px))",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    boxSizing: "border-box",
    background: "var(--mui-palette-background-paper)",
    boxShadow: "var(--mui-shadows-3)",
    position: "relative",
    zIndex: 1,
  } satisfies CSSProperties,
  action: {
    flex: 1,
    minWidth: 80,
    maxWidth: 168,
    height: 56,
    padding: "0 12px",
    border: "none",
    background: "transparent",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    cursor: "pointer",
    WebkitTapHighlightColor: "transparent",
    fontFamily: "inherit",
    transition: `color 250ms ${easing}, padding-top 250ms ${easing}`,
  } satisfies CSSProperties,
  icon: {
    width: 24,
    height: 24,
    display: "inline-flex",
  } satisfies CSSProperties,
  label: {
    lineHeight: 1.66,
    letterSpacing: "0.03333em",
    whiteSpace: "nowrap",
    transition: `font-size 200ms ${easing}`,
  } satisfies CSSProperties,
};

export function BottomNavigation<T extends string>({ items, value, onChange, ariaLabel }: BottomNavigationProps<T>) {
  return (
    <nav style={styles.root} aria-label={ariaLabel}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            aria-current={selected ? "page" : undefined}
            onClick={() => onChange(item.value)}
            style={{
              ...styles.action,
              color: selected ? "var(--mui-palette-primary-main)" : "var(--mui-palette-text-secondary)",
            }}
          >
            <span style={styles.icon} aria-hidden="true">
              {item.icon}
            </span>
            <span style={{ ...styles.label, fontSize: selected ? "0.875rem" : "0.75rem" }}>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

// 互換のため icons.tsx から再エクスポートする
export { MaterialIcon, materialIconPaths } from "./icons";
