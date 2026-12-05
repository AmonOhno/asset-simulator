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

/** Material Icons（Apache License 2.0）の SVG パスを 24px で描画する */
export function MaterialIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width={24} height={24} fill="currentColor" focusable="false">
      <path d={path} />
    </svg>
  );
}

/** タブバー用の Material Icons パス */
export const materialIconPaths = {
  // CalendarMonth
  calendarMonth:
    "M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2zm-8 4H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z",
  // Assessment
  assessment:
    "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z",
  // Autorenew
  autorenew:
    "M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z",
  // ListAlt
  listAlt:
    "M19 5v14H5V5h14m1.1-2H3.9c-.5 0-.9.4-.9.9v16.2c0 .4.4.9.9.9h16.2c.4 0 .9-.5.9-.9V3.9c0-.5-.5-.9-.9-.9zM11 7h6v2h-6V7zm0 4h6v2h-6v-2zm0 4h6v2h-6zM7 7h2v2H7zm0 4h2v2H7zm0 4h2v2H7z",
} as const;
