import type { CSSProperties } from "react";

type SizeVariant = "S" | "M" | "L" | "LL" | "Full";
type ColorVariant = "primary" | "secondary";

interface CommonButtonProps {
  label: string;
  sizeVariant?: SizeVariant;
  colorVariant?: ColorVariant;
  /** font size variant: S | M | L */
  fontSize?: "S" | "M" | "L";
  icon?: string;
  onClick?: () => void;
}

const sizeWidthMap: Record<SizeVariant, string> = {
  S: "60px",
  M: "120px",
  L: "160px",
  LL: "200px",
  Full: "100%",
};

const sizeHeightMap: Record<SizeVariant, string> = {
  S: "32px",
  M: "48px",
  L: "64px",
  LL: "48px",
  Full: "48px",
};

const fontSizeMap: Record<"S" | "M" | "L", number> = {
  S: 14,
  M: 16,
  L: 18,
};

const colorStyles: Record<ColorVariant, CSSProperties> = {
  primary: {
    backgroundColor: "var(--mui-palette-primary-main)",
    color: "var(--mui-palette-primary-contrastText)",
    border: "none",
    boxShadow: "var(--mui-shadows-2)",
  },
  secondary: {
    backgroundColor: "var(--mui-palette-background-paper)",
    color: "var(--mui-palette-primary-main)",
    border: "1px solid var(--mui-palette-primary-main)",
  },
};

// MUI Button（contained / outlined）準拠: 角丸 4px・fontWeight 500
const baseStyle: CSSProperties = {
  fontWeight: 500,
  borderRadius: 4,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  boxSizing: "border-box",
  transition: "background-color 250ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 250ms cubic-bezier(0.4, 0, 0.2, 1)",
};

export function CommonButton({
  label,
  sizeVariant = "M",
  colorVariant = "primary",
  fontSize = "M",
  icon,
  onClick,
}: CommonButtonProps) {
  const style: CSSProperties = {
    ...baseStyle,
    ...colorStyles[colorVariant],
    // Full 以外は最小幅として扱い、ラベルが折り返して枠からはみ出さないよう横に伸ばす
    ...(sizeVariant === "Full" ? { width: "100%" } : { minWidth: sizeWidthMap[sizeVariant] }),
    padding: "0 12px",
    whiteSpace: "nowrap",
    flexShrink: 0,
    height: sizeHeightMap[sizeVariant],
    fontSize: fontSizeMap[fontSize],
  };

  return (
    <button type="button" style={style} onClick={onClick}>
      {icon && <span aria-hidden="true">{icon}</span>}
      {label}
    </button>
  );
}
