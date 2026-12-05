import type { CSSProperties } from "react";

type ColorVariant = "blue" | "red" | "gray";

interface ColumnConfig<T> {
  label: string;
  key: keyof T & string;
  width?: string | number;
  align?: "left" | "center" | "right";
}

interface DataGridProps<T> {
  data: T[];
  columns: ColumnConfig<T>[];
  colorVariant?: ColorVariant;
}

const headerColorMap: Record<ColorVariant, CSSProperties> = {
  blue: { backgroundColor: "rgba(var(--mui-palette-primary-mainChannel) / 0.08)", color: "var(--mui-palette-primary-main)" },
  red: { backgroundColor: "rgba(var(--mui-palette-error-mainChannel) / 0.08)", color: "var(--mui-palette-error-main)" },
  gray: { backgroundColor: "var(--mui-palette-action-selected)", color: "var(--mui-palette-text-secondary)" },
};

const styles = {
  wrapper: {
    overflowX: "auto",
    width: "100%",
    boxSizing: "border-box",
  } satisfies CSSProperties,
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 13,
  } satisfies CSSProperties,
  th: {
    height: 40,
    padding: "0 8px",
    fontWeight: 600,
    whiteSpace: "nowrap",
    textAlign: "left",
    borderBottom: "1px solid var(--mui-palette-divider)",
  } satisfies CSSProperties,
  td: {
    height: 40,
    padding: "0 8px",
    whiteSpace: "nowrap",
    borderBottom: "1px solid var(--mui-palette-divider)",
  } satisfies CSSProperties,
};

export function DataGrid<T extends object>({
  data,
  columns,
  colorVariant = "gray",
}: DataGridProps<T>) {
  const headerColor = headerColorMap[colorVariant];

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  ...styles.th,
                  ...headerColor,
                  textAlign: col.align ?? "left",
                  ...(col.width != null ? { width: col.width } : {}),
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {columns.map((col) => (
                <td
                  key={col.key}
                  style={{
                    ...styles.td,
                    textAlign: col.align ?? "left",
                  }}
                >
                  {String(row[col.key as keyof T] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
