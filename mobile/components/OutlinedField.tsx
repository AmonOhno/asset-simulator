import { type CSSProperties, type ReactNode } from "react";

interface OutlinedFieldProps {
  label?: string;
  width?: string;
  /** 入力欄の下に出す補足（MUI の helperText） */
  helperText?: string;
  error?: boolean;
  children: ReactNode;
}

const labelStyle: CSSProperties = {
  position: "absolute",
  top: -9,
  left: 10,
  padding: "0 4px",
  fontSize: 12,
  lineHeight: "16px",
  color: "var(--mui-palette-text-secondary)",
  background: "var(--mui-palette-background-paper)",
  pointerEvents: "none",
  whiteSpace: "nowrap",
  maxWidth: "calc(100% - 24px)",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

/**
 * MUI TextField（variant="outlined"）のラベル表示。
 * ラベルを枠線の上に常に表示し、入力後も何の欄か分かるようにする（プレースホルダーだけに頼らない）。
 */
export function OutlinedField({ label, width = "100%", helperText, error, children }: OutlinedFieldProps) {
  if (!label && !helperText) return <>{children}</>;
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ position: "relative", width: "100%" }}>
        {children}
        {label && (
          <span style={{ ...labelStyle, ...(error ? { color: "var(--mui-palette-error-main)" } : {}) }}>{label}</span>
        )}
      </div>
      {helperText && (
        <div
          style={{
            margin: "0 14px",
            fontSize: 12,
            lineHeight: 1.66,
            color: error ? "var(--mui-palette-error-main)" : "var(--mui-palette-text-secondary)",
          }}
        >
          {helperText}
        </div>
      )}
    </div>
  );
}
