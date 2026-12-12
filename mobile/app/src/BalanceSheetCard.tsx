import { useMemo } from "react";
import { formatDateLocal } from "@asset-simulator/shared";
import type { BalanceSheetView } from "@asset-simulator/shared";
import { DateInput } from "@mobile-components/DateInput";
import { CommonButton } from "@mobile-components/CommonButton";
import { List, ListItem, ListSubheader, ListEmpty } from "@mobile-components/List";
import { AmountText } from "./AmountText";

type Props = {
  appliedAsOfDate: string;
  rows: BalanceSheetView[];
  onApply: (date: string) => void;
};

const fmt = formatDateLocal;

function getDatePresets() {
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  return [
    { label: "今日", date: fmt(now) },
    { label: "今月末", date: fmt(new Date(y, mo + 1, 0)) },
    { label: "先月末", date: fmt(new Date(y, mo, 0)) },
  ];
}

const groups = [
  { category: "Asset", label: "資産" },
  { category: "Liability", label: "負債" },
  { category: "Equity", label: "純資産" },
] as const;

// 資産・負債の内訳（純資産パネル配下に表示）
export function BalanceSheetCard({ appliedAsOfDate, rows, onApply }: Props) {
  const sorted = useMemo(() => [...rows].sort((a, b) => a.name.localeCompare(b.name, "ja")), [rows]);
  const total = (category: string) => sorted.filter((r) => r.category === category).reduce((sum, r) => sum + r.sumAmount, 0);
  const assetsTotal = total("Asset");
  const liabilityTotal = total("Liability");
  const netAssets = assetsTotal - liabilityTotal;

  return (
    <List>
      <li style={{ padding: "8px 16px 12px", display: "grid", gap: 12 }}>
        <DateInput label="基準日" value={appliedAsOfDate} onChange={onApply} sizeVariant="Full" />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {getDatePresets().map((p) => (
            <CommonButton key={p.label} label={p.label} sizeVariant="S" fontSize="S" colorVariant="secondary" onClick={() => onApply(p.date)} />
          ))}
        </div>
      </li>
      {groups.map((g) => {
        const items = sorted.filter((r) => r.category === g.category);
        if (g.category === "Equity" && items.length === 0) return null;
        return [
          <ListSubheader key={`${g.category}-h`}>{g.label}</ListSubheader>,
          items.length === 0 ? <ListEmpty key={`${g.category}-e`}>{g.label}の科目はありません</ListEmpty> : null,
          ...items.map((r) => <ListItem key={r.accountId} primary={r.name} trailing={<AmountText value={r.sumAmount} />} />),
        ];
      })}
      <ListItem primary={<strong>資産合計</strong>} trailing={<AmountText value={assetsTotal} bold />} />
      <ListItem primary={<strong>負債合計</strong>} trailing={<AmountText value={liabilityTotal} bold />} />
      <ListItem primary={<strong>純資産合計</strong>} trailing={<AmountText value={netAssets} bold signColor />} noDivider />
    </List>
  );
}
