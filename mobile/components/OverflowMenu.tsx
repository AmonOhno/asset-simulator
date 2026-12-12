import { useState, type CSSProperties } from "react";
import { IconButton } from "./IconButton";
import { materialIconPaths } from "./icons";

export interface OverflowMenuItem {
  label: string;
  onClick: () => void;
  /** 削除など取り消せない操作は error 色で表示する */
  destructive?: boolean;
}

interface OverflowMenuProps {
  items: OverflowMenuItem[];
  /** ⋮ ボタンのスクリーンリーダー向けの名前 */
  label?: string;
  /** ⋮ アイコンの色 */
  color?: string;
}

const styles = {
  root: { position: "relative", display: "inline-flex" } satisfies CSSProperties,
  backdrop: { position: "fixed", inset: 0, zIndex: 1100 } satisfies CSSProperties,
  paper: {
    position: "absolute",
    top: 40,
    right: 0,
    minWidth: 160,
    padding: "8px 0",
    background: "var(--mui-palette-background-paper)",
    borderRadius: 4,
    boxShadow: "var(--mui-shadows-8)",
    zIndex: 1101,
  } satisfies CSSProperties,
  item: {
    display: "block",
    width: "100%",
    minHeight: 48,
    padding: "6px 16px",
    border: "none",
    background: "transparent",
    textAlign: "left",
    fontSize: 16,
    whiteSpace: "nowrap",
  } satisfies CSSProperties,
};

/** MUI Menu 準拠の「⋮」メニュー。行のタップ（編集）と競合しないよう、クリックは親へ伝えない */
export function OverflowMenu({ items, label = "その他の操作", color }: OverflowMenuProps) {
  const [open, setOpen] = useState(false);
  return (
    <span style={styles.root} onClick={(e) => e.stopPropagation()}>
      <IconButton icon={materialIconPaths.moreVert} label={label} color={color} edge="end" onClick={() => setOpen((v) => !v)} />
      {open && (
        <>
          <div style={styles.backdrop} onClick={() => setOpen(false)} />
          <div role="menu" style={styles.paper}>
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                style={{
                  ...styles.item,
                  color: item.destructive ? "var(--mui-palette-error-main)" : "var(--mui-palette-text-primary)",
                }}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </span>
  );
}
