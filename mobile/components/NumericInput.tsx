import { useState, type CSSProperties } from "react";
import { OutlinedField } from "./OutlinedField";

type SizeVariant = "S" | "M" | "L" | "Full";
type FontSizeVariant = "S" | "M" | "L";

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

interface NumericInputProps {
  /** 枠線上に表示するラベル */
  label?: string;
  value: number;
  unit?: string;
  min?: number;
  max?: number;
  error?: string;
  /** 表示用プレースホルダー。指定すると value が 0 のとき入力欄を空にして背面テキストを表示する */
  placeholder?: string;
  /** マイナス値の入力を許可する（モバイル向けに符号反転ボタンを表示） */
  allowNegative?: boolean;
  onBlur?: (value: number) => void;
  sizeVariant?: SizeVariant;
  fontSize?: FontSizeVariant;
}

const styles = {
  wrapper: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    width: "100%",
  } satisfies CSSProperties,
  inputRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  } satisfies CSSProperties,
  input: {
    fontSize: 16,
    padding: "0 12px",
    borderRadius: 4,
    border: "1px solid var(--mui-palette-outlined-border)",
    boxSizing: "border-box",
    textAlign: "right",
    flex: 1,
    color: "var(--mui-palette-text-primary)",
    backgroundColor: "var(--mui-palette-background-paper)",
    width: "100%", 
    minWidth: 0,
  } satisfies CSSProperties,
  inputError: {
    borderColor: "var(--mui-palette-error-main)",
  } satisfies CSSProperties,
  unit: {
    fontSize: 14,
    color: "var(--mui-palette-text-secondary)",
    whiteSpace: "nowrap",
  } satisfies CSSProperties,
  signButton: {
    flexShrink: 0,
    width: 36,
    alignSelf: "stretch",
    borderRadius: 4,
    // 操作できることが分かるよう、入力欄（グレー枠）と区別して主色の枠線ボタンにする
    border: "1px solid var(--mui-palette-primary-main)",
    backgroundColor: "var(--mui-palette-background-paper)",
    color: "var(--mui-palette-primary-main)",
    fontSize: 18,
    fontWeight: 700,
    cursor: "pointer",
  } satisfies CSSProperties,
  errorText: {
    fontSize: 12,
    color: "var(--mui-palette-error-main)",
    margin: 0,
  } satisfies CSSProperties,
};

export function NumericInput({
  label,
  value,
  unit,
  min,
  max,
  error,
  placeholder,
  allowNegative = false,
  onBlur,
  sizeVariant = "Full",
  fontSize = "M",
}: NumericInputProps) {
  // placeholder 指定時は 0 を空欄として表示し、背面テキストを見せる
  const display = (n: number) => (placeholder != null && n === 0 ? "" : String(n));
  const [localValue, setLocalValue] = useState(() => display(value));

  const commit = (raw: string) => {
    let parsed = parseFloat(raw);
    if (isNaN(parsed)) {
      parsed = placeholder != null ? 0 : value;
    }
    if (min != null && parsed < min) parsed = min;
    if (max != null && parsed > max) parsed = max;
    setLocalValue(display(parsed));
    onBlur?.(parsed);
  };

  const handleBlur = () => commit(localValue);

  const toggleSign = () => {
    const parsed = parseFloat(localValue);
    if (isNaN(parsed) || parsed === 0) return;
    commit(String(-parsed));
  };

  const wrapperStyle: CSSProperties = {
    ...styles.wrapper,
    width: sizeWidthMap[sizeVariant],
  };

  return (
    <div style={wrapperStyle}>
      <div style={styles.inputRow}>
        {allowNegative && (
          <button
            type="button"
            aria-label="符号を反転"
            onClick={toggleSign}
            style={{ ...styles.signButton, height: sizeHeightMap[sizeVariant] }}
          >
            ±
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0, display: "flex" }}>
        <OutlinedField label={label} error={!!error}>
        <input
          type="text"
          aria-label={label}
          // 金額入力は数字のみ。マイナスは ± ボタンで入力するためテンキーで十分
          inputMode="numeric"
          placeholder={placeholder}
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleBlur}
          style={{
            ...styles.input,
            height: sizeHeightMap[sizeVariant],
            fontSize: fontSizeMap[fontSize],
            ...(error ? styles.inputError : {}),
            ...(label ? { width: "100%" } : {}),
          }}
        />
        </OutlinedField>
        </div>
        {unit && <span style={styles.unit}>{unit}</span>}
      </div>
      {error && <p style={styles.errorText}>{error}</p>}
    </div>
  );
}
