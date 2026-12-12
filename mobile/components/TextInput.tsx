import type { CSSProperties } from "react";
import { OutlinedField } from "./OutlinedField";

type SizeVariant = "S" | "M" | "L" | "Full";
type FontSizeVariant = "S" | "M" | "L";

interface TextInputProps {
  /** 枠線上に表示するラベル（MUI TextField の label） */
  label?: string;
  placeholder?: string;
  sizeVariant?: SizeVariant;
  fontSize?: FontSizeVariant;
  value: string;
  onBlur?: () => void;
  onChange?: (value: string) => void;
}

const sizeWidthMap: Record<SizeVariant, string> = {
  S: "120px",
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

const styles = {
  input: {
    fontSize: 16,
    padding: "0 12px",
    borderRadius: 4,
    border: "1px solid var(--mui-palette-outlined-border)",
    boxSizing: "border-box",
    color: "var(--mui-palette-text-primary)",
    backgroundColor: "var(--mui-palette-background-paper)",
  } satisfies CSSProperties,
  placeholder: {
    color: "var(--mui-palette-text-secondary)",
  } satisfies CSSProperties,
};

export function TextInput({
  label,
  placeholder,
  sizeVariant = "Full",
  fontSize = "M",
  value,
  onBlur,
  onChange,
}: TextInputProps) {
  const inputStyle: CSSProperties = {
    ...styles.input,
    width: label ? "100%" : sizeWidthMap[sizeVariant],
    height: sizeHeightMap[sizeVariant],
    fontSize: fontSizeMap[fontSize],
  };

  return (
    <OutlinedField label={label} width={sizeWidthMap[sizeVariant]}>
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      onBlur={onBlur}
      style={inputStyle}
      className="text-input"
      aria-label={label}
    />
    </OutlinedField>
  );
}
