import { type CSSProperties } from "react";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** スクリーンリーダー向けの名前 */
  label: string;
  disabled?: boolean;
}

/** MUI Switch 準拠: トラック 34×14・つまみ 20px、オン時は主色 */
export function Switch({ checked, onChange, label, disabled = false }: SwitchProps) {
  const root: CSSProperties = {
    position: "relative",
    width: 58,
    height: 38,
    flexShrink: 0,
    padding: 0,
    border: "none",
    background: "transparent",
    opacity: disabled ? 0.38 : 1,
  };
  const track: CSSProperties = {
    position: "absolute",
    top: 12,
    left: 12,
    width: 34,
    height: 14,
    borderRadius: 7,
    background: checked ? "var(--mui-palette-primary-main)" : "rgba(0, 0, 0, 0.38)",
    opacity: checked ? 0.5 : 1,
    transition: "background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)",
  };
  const thumb: CSSProperties = {
    position: "absolute",
    top: 9,
    left: checked ? 29 : 9,
    width: 20,
    height: 20,
    borderRadius: "50%",
    background: checked ? "var(--mui-palette-primary-main)" : "#fafafa",
    boxShadow: "var(--mui-shadows-1)",
    transition: "left 150ms cubic-bezier(0.4, 0, 0.2, 1)",
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      style={root}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <span style={track} />
      <span style={thumb} />
    </button>
  );
}
