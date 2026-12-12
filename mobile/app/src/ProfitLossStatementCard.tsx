import { useMemo } from "react";
import type { ProfitLossView } from "@asset-simulator/shared";
import { List, ListItem, ListSubheader, ListEmpty } from "@mobile-components/List";
import { AmountText } from "./AmountText";

type Props = {
  rows: ProfitLossView[];
};

// 収益・費用の内訳（純利益パネル配下に表示）。期間は画面上部の期間指定に従う
export function ProfitLossStatementCard({ rows }: Props) {
  const sorted = useMemo(() => [...rows].sort((a, b) => a.name.localeCompare(b.name, "ja")), [rows]);
  const revenue = sorted.filter((r) => r.category === "Revenue");
  const expense = sorted.filter((r) => r.category === "Expense");
  const revenueTotal = revenue.reduce((sum, r) => sum + r.sumAmount, 0);
  const expenseTotal = expense.reduce((sum, r) => sum + r.sumAmount, 0);
  const profit = revenueTotal - expenseTotal;

  return (
    <List>
      <ListSubheader>収益</ListSubheader>
      {revenue.length === 0 && <ListEmpty>この期間の収益はありません</ListEmpty>}
      {revenue.map((r) => (
        <ListItem key={r.accountId} primary={r.name} trailing={<AmountText value={r.sumAmount} />} />
      ))}
      <ListItem primary={<strong>収益合計</strong>} trailing={<AmountText value={revenueTotal} bold />} />

      <ListSubheader>費用</ListSubheader>
      {expense.length === 0 && <ListEmpty>この期間の費用はありません</ListEmpty>}
      {expense.map((r) => (
        <ListItem key={r.accountId} primary={r.name} trailing={<AmountText value={r.sumAmount} />} />
      ))}
      <ListItem primary={<strong>費用合計</strong>} trailing={<AmountText value={expenseTotal} bold />} />

      <ListItem primary={<strong>当期純利益</strong>} trailing={<AmountText value={profit} bold signColor />} noDivider />
    </List>
  );
}
