import { type CSSProperties } from "react";
import { MaterialIcon, materialIconPaths } from "./icons";

interface FabProps {
  label: string;
  onClick: () => void;
  /** 既定は「＋」 */
  icon?: string;
}

const style: CSSProperties = {
  position: "fixed",
  right: 16,
  // 下部タブバー（56px + セーフエリア）の上に置く
  bottom: "calc(56px + 16px + env(safe-area-inset-bottom, 0px))",
  zIndex: 1050,
  height: 48,
  padding: "0 20px 0 16px",
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  border: "none",
  borderRadius: 24,
  background: "var(--mui-palette-primary-main)",
  color: "var(--mui-palette-primary-contrastText)",
  boxShadow: "var(--mui-shadows-6)",
  fontSize: "0.9375rem",
  fontWeight: 500,
  letterSpacing: "0.02857em",
};

/** MUI Fab（variant="extended"）準拠: 画面の主要な追加操作 */
export function Fab({ label, onClick, icon = materialIconPaths.add }: FabProps) {
  return (
    <button type="button" style={style} onClick={onClick}>
      <MaterialIcon path={icon} />
      {label}
    </button>
  );
}
