import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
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

const ITEM_HEIGHT = 48;
const PAPER_PADDING = 8;

const styles = {
  root: { display: "inline-flex" } satisfies CSSProperties,
  backdrop: { position: "fixed", inset: 0, zIndex: 1300 } satisfies CSSProperties,
  paper: {
    position: "fixed",
    minWidth: 160,
    padding: `${PAPER_PADDING}px 0`,
    background: "var(--mui-palette-background-paper)",
    borderRadius: 4,
    boxShadow: "var(--mui-shadows-8)",
    zIndex: 1301,
  } satisfies CSSProperties,
  item: {
    display: "block",
    width: "100%",
    minHeight: ITEM_HEIGHT,
    padding: "6px 16px",
    border: "none",
    background: "transparent",
    textAlign: "left",
    fontSize: 16,
    whiteSpace: "nowrap",
  } satisfies CSSProperties,
};

/** ボタンの真下（下に収まらなければ真上）に右端を揃えて置く */
function getPaperPosition(button: HTMLElement, itemCount: number): CSSProperties {
  const rect = button.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const height = itemCount * ITEM_HEIGHT + PAPER_PADDING * 2;
  const right = clientWidth - rect.right;
  const opensUpward = rect.bottom + height > clientHeight && rect.top >= height;
  return opensUpward ? { right, bottom: clientHeight - rect.top } : { right, top: rect.bottom };
}

/**
 * MUI Menu 準拠の「⋮」メニュー。行のタップ（編集）と競合しないよう、クリックは親へ伝えない。
 * Section などの overflow: hidden に切り取られないよう、メニュー本体は body 直下に描画する
 */
export function OverflowMenu({ items, label = "その他の操作", color }: OverflowMenuProps) {
  // 開いている間だけ表示位置を持つ（null は閉じている状態）
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const open = position !== null;
  const close = () => setPosition(null);

  useEffect(() => {
    if (!open) return;
    const handleClose = () => setPosition(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    // 画面回転などでボタンの位置が変わったら、ずれた位置に残さず閉じる
    window.addEventListener("resize", handleClose);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleClose);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <span style={styles.root} onClick={(e) => e.stopPropagation()}>
      <IconButton
        icon={materialIconPaths.moreVert}
        label={label}
        color={color}
        edge="end"
        onClick={(e) => setPosition(open ? null : getPaperPosition(e.currentTarget, items.length))}
      />
      {open && createPortal(
        <>
          <div style={styles.backdrop} onClick={close} />
          <div role="menu" style={{ ...styles.paper, ...position }}>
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
                  close();
                  item.onClick();
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </span>
  );
}
