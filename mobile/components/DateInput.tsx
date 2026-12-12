import type { CSSProperties } from "react";
import { OutlinedField } from "./OutlinedField";

type SizeVariant = "S" | "M" | "L" | "Full";
type FontSizeVariant = "S" | "M" | "L";

const sizeWidthMap: Record<SizeVariant, string> = {
  S: "130px",
  M: "160px",
  L: "240px",
  Full: "100%",
};

const sizeHeightMap: Record<SizeVariant, string> = {
  S: "32px",
  M: "48px",
  L: "56px",
  Full: "48px",
};

const fontSizeMap: Record<FontSizeVariant, number> = {
  S: 14,
  M: 16,
  L: 18,
};

interface DateInputProps {
  /** 枠線上に表示するラベル */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  readOnly?: boolean;
  sizeVariant?: SizeVariant;
  fontSize?: FontSizeVariant;
}

const DATE_MIN = "2000-01-01";
const DATE_MAX = "2100-12-31";

const styles = {
  input: {
    padding: "0 12px",
    borderRadius: 4,
    border: "1px solid var(--mui-palette-outlined-border)",
    boxSizing: "border-box",
    width: "100%",
    color: "var(--mui-palette-text-primary)",
    backgroundColor: "var(--mui-palette-background-paper)",
  } satisfies CSSProperties,
};

export function DateInput({ label, value, onChange, onBlur, readOnly = false, sizeVariant = "Full", fontSize = "M" }: DateInputProps) {
  const inputStyle: CSSProperties = {
    ...styles.input,
    width: label ? "100%" : sizeWidthMap[sizeVariant],
    height: sizeHeightMap[sizeVariant],
    fontSize: fontSizeMap[fontSize],
    ...(readOnly ? { backgroundColor: "var(--mui-palette-action-hover)", color: "var(--mui-palette-text-secondary)" } : {}),
  };

  return (
    <OutlinedField label={label} width={sizeWidthMap[sizeVariant]}>
    <input
      type="date"
      aria-label={label}
      value={value}
      min={DATE_MIN}
      max={DATE_MAX}
      readOnly={readOnly}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      style={inputStyle}
    />
    </OutlinedField>
  );
}
