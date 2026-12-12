interface AmountTextProps {
  value: number;
  bold?: boolean;
  /** プラスを success、マイナスを error 色で表示する */
  signColor?: boolean;
}

/** 金額表示（右寄せのリスト末尾用） */
export function AmountText({ value, bold = false, signColor = false }: AmountTextProps) {
  const color = signColor
    ? value >= 0
      ? "var(--mui-palette-success-main)"
      : "var(--mui-palette-error-main)"
    : "var(--mui-palette-text-primary)";
  return (
    <span style={{ fontSize: "1rem", fontWeight: bold ? 500 : 400, color, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", paddingRight: 8 }}>
      ¥{value.toLocaleString()}
    </span>
  );
}
