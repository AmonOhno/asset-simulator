import { useEffect, useMemo, useState } from "react";
import {
  useFinancialStore,
  fetchProfitLoss,
  todayLocalString,
  computeGoalProgress,
  formatGoalLabel,
  isSameAccountSet,
  describeSupabaseError,
} from "@asset-simulator/shared";
import type { Goal, GoalPeriod } from "@asset-simulator/shared";
import type { PeriodRange } from "@mobile-components/periodSelector.utils";
import { SelectInput } from "@mobile-components/SelectInput";
import { MultiSelectInput } from "@mobile-components/MultiSelectInput";
import { NumericInput } from "@mobile-components/NumericInput";
import { TextInput } from "@mobile-components/TextInput";
import { CommonButton } from "@mobile-components/CommonButton";
import { Dialog } from "@mobile-components/Dialog";
import { Section } from "@mobile-components/Section";
import { List, ListEmpty } from "@mobile-components/List";
import { OverflowMenu } from "@mobile-components/OverflowMenu";
import { useFeedback } from "@mobile-components/Feedback";

const periodOptions: { label: string; value: GoalPeriod }[] = [
  { label: "日次", value: "day" },
  { label: "月次", value: "month" },
];

const periodLabel: Record<GoalPeriod, string> = {
  day: "日次",
  month: "月次",
};

const periodBadgeStyle: Record<GoalPeriod, { background: string; color: string }> = {
  day: { background: "rgba(var(--mui-palette-success-mainChannel) / 0.08)", color: "var(--mui-palette-success-main)" },
  month: { background: "rgba(var(--mui-palette-primary-mainChannel) / 0.08)", color: "var(--mui-palette-primary-dark)" },
};

// 目標期間ごとの実績金額 (勘定科目ID -> 実績支出額)
type ActualByAccount = Record<GoalPeriod, Record<string, number>>;

interface GoalCardProps {
  /** 月次目標の対象期間。ダッシュボードの月次指定期間と同期した値を App から受け取る */
  monthRange: PeriodRange;
  /** 取引の登録・編集・削除で増分されるシグナル。変化時に実績を再取得する */
  refreshSignal?: number;
}

export function GoalCard({ monthRange, refreshSignal }: GoalCardProps) {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const goals = useFinancialStore((s) => s.goals);
  const fetchGoals = useFinancialStore((s) => s.fetchGoals);
  const addGoal = useFinancialStore((s) => s.addGoal);
  const updateGoal = useFinancialStore((s) => s.updateGoal);
  const deleteGoal = useFinancialStore((s) => s.deleteGoal);

  const { notify, confirm } = useFeedback();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // 編集中の目標。null の場合は新規作成
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [name, setName] = useState("");
  const [accountIds, setAccountIds] = useState<string[]>([]);
  const [period, setPeriod] = useState<GoalPeriod>("month");
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actualByAccount, setActualByAccount] = useState<ActualByAccount>({ day: {}, month: {} });

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  // 目標に対する実績支出（日次は当日分、月次はダッシュボードの月次指定期間分）を取得し、進捗表示に利用する
  useEffect(() => {
    if (goals.length === 0) return;
    let isMounted = true;
    const today = todayLocalString();

    const toActualMap = (rows: { category: string; accountId: string; sumAmount: number }[]) => {
      const map: Record<string, number> = {};
      rows.filter((r) => r.category === "Expense").forEach((r) => {
        map[r.accountId] = r.sumAmount;
      });
      return map;
    };

    Promise.all([
      fetchProfitLoss(today, today),
      fetchProfitLoss(monthRange.startDate, monthRange.endDate),
    ]).then(([dayRows, monthRows]) => {
      if (!isMounted) return;
      setActualByAccount({ day: toActualMap(dayRows), month: toActualMap(monthRows) });
    });

    return () => {
      isMounted = false;
    };
  }, [goals, monthRange.startDate, monthRange.endDate, refreshSignal]);

  // 支出目標は費用科目に対して設定する
  const expenseAccountOptions = useMemo(
    () =>
      journalAccounts
        .filter((a) => a.category === "Expense")
        .map((a) => ({ label: a.name, value: a.id })),
    [journalAccounts]
  );
  const accountName = useMemo(() => {
    const map: Record<string, string> = {};
    journalAccounts.forEach((a) => {
      map[a.id] = a.name;
    });
    return map;
  }, [journalAccounts]);

  const openDialog = (goal?: Goal) => {
    setEditingGoal(goal ?? null);
    setName(goal?.name ?? "");
    setAccountIds(goal?.accountIds ?? []);
    setPeriod(goal?.period ?? "month");
    setAmount(goal?.amount ?? 0);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
  };

  const saveGoal = async () => {
    if (accountIds.length === 0) {
      notify("対象の勘定科目を1つ以上選択してください");
      return;
    }
    if (!amount || amount <= 0) {
      notify("目標金額を正しく入力してください");
      return;
    }

    // 同じ対象科目・期間の目標が既にある場合は、新規追加ではなくその目標を更新する
    const duplicated = goals.find(
      (g) => g.id !== editingGoal?.id && g.period === period && isSameAccountSet(g.accountIds, accountIds)
    );
    const target = editingGoal ?? duplicated;

    setBusy(true);
    try {
      if (target) {
        await updateGoal({ ...target, name, accountIds, period, amount });
      } else {
        await addGoal({ name, accountIds, period, amount, userId: "" });
      }
      notify("支出目標を保存しました");
      closeDialog();
    } catch (error) {
      console.error("Failed to save goal:", error);
      notify(`支出目標の保存に失敗しました。${describeSupabaseError(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const removeGoal = async (goal: Goal) => {
    const ok = await confirm({
      title: `「${formatGoalLabel(goal, accountName)}」を削除しますか？`,
      confirmLabel: "削除",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteGoal(goal);
    } catch (error) {
      console.error("Failed to delete goal:", error);
      notify(`支出目標の削除に失敗しました。${describeSupabaseError(error)}`);
    }
  };

  return (
    <>
      <Section
        title="支出目標"
        action={<CommonButton label="＋ 追加" colorVariant="text" sizeVariant="S" onClick={() => openDialog()} />}
        disablePadding
      >
        <List flat>
          {goals.length === 0 && <ListEmpty>設定された支出目標はありません。「＋ 追加」から設定できます。</ListEmpty>}
          {goals.map((goal, index) => {
            const { actual, percent, overBudget, diff } = computeGoalProgress(goal, actualByAccount[goal.period] ?? {});
            const periodText =
              goal.period === "month" ? `${monthRange.startDate} 〜 ${monthRange.endDate}` : todayLocalString();
            const targetNames = goal.accountIds.map((id) => accountName[id] ?? id);
            return (
              <li
                key={goal.id}
                style={{
                  position: "relative",
                  borderBottom: index === goals.length - 1 ? "none" : "1px solid var(--mui-palette-divider)",
                }}
              >
                {/* ⋮ メニューはタップ領域と入れ子にしない */}
                <div style={{ position: "absolute", top: 6, right: 8 }}>
                  <OverflowMenu
                    label={`${formatGoalLabel(goal, accountName)} の操作`}
                    items={[
                      { label: "編集", onClick: () => openDialog(goal) },
                      { label: "削除", onClick: () => removeGoal(goal), destructive: true },
                    ]}
                  />
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openDialog(goal)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDialog(goal);
                    }
                  }}
                  style={{ display: "grid", gap: 6, padding: "12px 16px", cursor: "pointer" }}
                >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, minHeight: 28, paddingRight: 40 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <span style={{ fontSize: "1rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {formatGoalLabel(goal, accountName)}
                    </span>
                    <span
                      style={{
                        // MUI Chip（size="small"）準拠
                        flexShrink: 0,
                        fontSize: 12,
                        lineHeight: "24px",
                        padding: "0 8px",
                        borderRadius: 12,
                        ...periodBadgeStyle[goal.period],
                      }}
                    >
                      {periodLabel[goal.period]}
                    </span>
                  </div>
                </div>
                {/* 対象科目が複数の場合、合計の内訳が分かるよう科目名を並べて表示する */}
                <div style={{ fontSize: "0.875rem", color: "var(--mui-palette-text-secondary)", }}>
                  対象科目（{targetNames.length} 件）: {targetNames.join(" / ")}
                  <br />
                  対象期間: {periodText}
                </div>
                {/* MUI LinearProgress（determinate）準拠 */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    style={{ flex: 1, height: 4, borderRadius: 2, background: overBudget ? "rgba(var(--mui-palette-error-mainChannel) / 0.24)" : "rgba(var(--mui-palette-primary-mainChannel) / 0.24)", overflow: "hidden" }}
                  >
                    <div
                      style={{
                        width: `${Math.min(percent, 100)}%`,
                        height: "100%",
                        background: overBudget ? "var(--mui-palette-error-main)" : "var(--mui-palette-primary-main)",
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 500, color: overBudget ? "var(--mui-palette-error-main)" : "var(--mui-palette-text-secondary)" }}>
                    {percent}%
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 12 }}>
                  <span style={{ color: "var(--mui-palette-text-secondary)" }}>
                    実績 ¥{actual.toLocaleString()} / 目標 ¥{goal.amount.toLocaleString()}
                  </span>
                  <span style={{ fontWeight: 500, color: overBudget ? "var(--mui-palette-error-main)" : "var(--mui-palette-success-main)" }}>
                    {overBudget ? `¥${diff.toLocaleString()} 超過` : `残り ¥${diff.toLocaleString()}`}
                  </span>
                </div>
                </div>
              </li>
            );
          })}
        </List>
      </Section>
      <Dialog isOpen={isDialogOpen} onClose={closeDialog} title={editingGoal ? "支出目標の編集" : "支出目標の設定"}>
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "grid", gap: 4 }}>
            <TextInput label="目標名（任意）" placeholder="例: 食まわり合計" value={name} onChange={setName} sizeVariant="Full" />
            <div style={{ margin: "0 14px", fontSize: 12, color: "var(--mui-palette-text-secondary)" }}>
              未入力の場合は対象科目名から自動で表示します。
            </div>
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <div style={{ fontSize: 14, color: "var(--mui-palette-text-secondary)" }}>
              対象の勘定科目（複数選択可・{accountIds.length} 件選択中）
            </div>
            <MultiSelectInput
              options={expenseAccountOptions}
              values={accountIds}
              onChange={setAccountIds}
              sizeVariant="M"
              emptyMessage="費用科目が登録されていません"
            />
            <div style={{ margin: "0 14px", fontSize: 12, color: "var(--mui-palette-text-secondary)" }}>
              選択した科目の実績を合計して目標と比較します。
            </div>
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <SelectInput label="期間" options={periodOptions} value={period} onChange={(v) => setPeriod(v as GoalPeriod)} sizeVariant="Full" />
            <div style={{ margin: "0 14px", fontSize: 12, color: "var(--mui-palette-text-secondary)" }}>
              {period === "month"
                ? `対象期間: ${monthRange.startDate} 〜 ${monthRange.endDate}（PL/BS の期間指定と同期）`
                : `対象期間: 当日（${todayLocalString()}）`}
            </div>
          </div>
          <NumericInput label="目標金額" value={amount} unit="円" onBlur={setAmount} sizeVariant="Full" />
          <CommonButton label={busy ? "保存中..." : "保存"} sizeVariant="Full" disabled={busy} onClick={saveGoal} />
        </div>
      </Dialog>
    </>
  );
}
