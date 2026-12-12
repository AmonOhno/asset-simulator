import { type CSSProperties, type MouseEvent } from "react";
import { MaterialIcon } from "./icons";

interface IconButtonProps {
  /** materialIconPaths のパス */
  icon: string;
  /** スクリーンリーダー向けの名前（必須） */
  label: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  /** アイコンの色。既定は親の文字色を継承 */
  color?: string;
  edge?: "start" | "end";
}

/** MUI IconButton 準拠: 40px の円形タッチ領域にアイコン 24px */
export function IconButton({ icon, label, onClick, color, edge }: IconButtonProps) {
  const style: CSSProperties = {
    width: 40,
    height: 40,
    flexShrink: 0,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    border: "none",
    borderRadius: "50%",
    background: "transparent",
    color: color ?? "inherit",
    padding: 0,
    ...(edge === "start" ? { marginLeft: -8 } : edge === "end" ? { marginRight: -8 } : {}),
  };
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} style={style}>
      <MaterialIcon path={icon} />
    </button>
  );
}
