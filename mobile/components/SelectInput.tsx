import type { CSSProperties } from "react";
import { OutlinedField } from "./OutlinedField";

type SizeVariant = "S" | "M" | "L" | "Full";
type FontSizeVariant = "S" | "M" | "L";

const sizeWidthMap: Record<SizeVariant, string> = {
  S: "140px",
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

interface SelectOption {
  label: string;
  value: string | number;
}

interface SelectInputProps {
  options: SelectOption[];
  value: string | number;
  onChange: (value: string) => void;
  sizeVariant?: SizeVariant;
  fontSize?: FontSizeVariant;
  /** 枠線上に表示するラベル（MUI TextField select の label） */
  label?: string;
  /** label の htmlFor と紐づける場合に指定 */
  id?: string;
}

const styles = {
  wrapper: {
    position: "relative",
    width: "100%",
  } satisfies CSSProperties,
  select: {
    padding: "0 36px 0 12px",
    borderRadius: 4,
    border: "1px solid var(--mui-palette-outlined-border)",
    boxSizing: "border-box",
    width: "100%",
    color: "var(--mui-palette-text-primary)",
    backgroundColor: "var(--mui-palette-background-paper)",
    appearance: "none",
    cursor: "pointer",
  } satisfies CSSProperties,
  icon: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
    width: 16,
    height: 16,
    color: "var(--mui-palette-text-secondary)",
  } satisfies CSSProperties,
};

function ChevronDownIcon() {
  return (
    <svg
      style={styles.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function SelectInput({ options, value, onChange, sizeVariant = "Full", fontSize = "M", id, label }: SelectInputProps) {
  const wrapperStyle: CSSProperties = {
    ...styles.wrapper,
    width: sizeWidthMap[sizeVariant],
  };

  const selectStyle: CSSProperties = {
    ...styles.select,
    height: sizeHeightMap[sizeVariant],
    fontSize: fontSizeMap[fontSize],
  };

  return (
    <OutlinedField label={label} width={sizeWidthMap[sizeVariant]}>
    <div style={label ? { ...wrapperStyle, width: "100%" } : wrapperStyle}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={selectStyle}
        aria-label={label}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon />
    </div>
    </OutlinedField>
  );
}
