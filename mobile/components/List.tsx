import { type CSSProperties, type ReactNode } from "react";

interface ListProps {
  children?: ReactNode;
  /** Section などの面の中に置く場合、影と角丸を付けない */
  flat?: boolean;
}

interface ListItemProps {
  primary: ReactNode;
  secondary?: ReactNode;
  /** 右端に置く要素（金額・スイッチ・⋮ メニューなど） */
  trailing?: ReactNode;
  /** 指定すると行全体がタップできる（編集画面を開くなど） */
  onClick?: () => void;
  /** 区切り線を出さない（最後の行など） */
  noDivider?: boolean;
}

const styles = {
  list: {
    margin: 0,
    padding: "8px 0",
    listStyle: "none",
    background: "var(--mui-palette-background-paper)",
    borderRadius: 4,
    boxShadow: "var(--mui-shadows-1)",
  } satisfies CSSProperties,
  item: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    minHeight: 56,
    padding: "8px 8px 8px 16px",
    boxSizing: "border-box",
    textAlign: "left",
  } satisfies CSSProperties,
  text: { flex: 1, minWidth: 0 } satisfies CSSProperties,
  primary: {
    fontSize: "1rem",
    lineHeight: 1.5,
    color: "var(--mui-palette-text-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  } satisfies CSSProperties,
  secondary: {
    fontSize: "0.875rem",
    lineHeight: 1.43,
    color: "var(--mui-palette-text-secondary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  } satisfies CSSProperties,
  trailing: { display: "flex", alignItems: "center", gap: 4, flexShrink: 0 } satisfies CSSProperties,
  subheader: {
    padding: "0 16px",
    lineHeight: "48px",
    fontSize: "0.875rem",
    fontWeight: 500,
    color: "var(--mui-palette-primary-main)",
  } satisfies CSSProperties,
  empty: {
    padding: "16px",
    fontSize: "0.875rem",
    color: "var(--mui-palette-text-secondary)",
  } satisfies CSSProperties,
};

/** MUI List 準拠: Paper（elevation 1）上に行を並べる */
export function List({ children, flat = false }: ListProps) {
  return <ul style={flat ? { ...styles.list, boxShadow: "none", borderRadius: 0, padding: 0 } : styles.list}>{children}</ul>;
}

/** MUI ListItem / ListItemButton 準拠: 1 行目 16px・2 行目 14px（text.secondary） */
export function ListItem({ primary, secondary, trailing, onClick, noDivider }: ListItemProps) {
  const style: CSSProperties = {
    ...styles.item,
    borderBottom: noDivider ? "none" : "1px solid var(--mui-palette-divider)",
  };
  const text = (
    <>
      <div style={styles.primary}>{primary}</div>
      {secondary != null && <div style={styles.secondary}>{secondary}</div>}
    </>
  );
  return (
    <li style={style}>
      {onClick ? (
        // タップ領域は本文部分。末尾の操作（⋮ やスイッチ）と入れ子にしない
        <div
          role="button"
          tabIndex={0}
          style={{ ...styles.text, cursor: "pointer", alignSelf: "stretch", display: "flex", flexDirection: "column", justifyContent: "center" }}
          onClick={onClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClick();
            }
          }}
        >
          {text}
        </div>
      ) : (
        <div style={styles.text}>{text}</div>
      )}
      {trailing != null && <div style={styles.trailing}>{trailing}</div>}
    </li>
  );
}

/** MUI ListSubheader 準拠: グループ見出し（主色）。trailing には右端の列の見出し（スイッチの意味など）を置ける */
export function ListSubheader({ children, trailing }: { children?: ReactNode; trailing?: ReactNode }) {
  if (trailing == null) return <li style={styles.subheader}>{children}</li>;
  return (
    <li style={{ ...styles.subheader, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
      <span>{children}</span>
      {trailing}
    </li>
  );
}

/** リストが空のときの説明文 */
export function ListEmpty({ children }: { children?: ReactNode }) {
  return <li style={styles.empty}>{children}</li>;
}
