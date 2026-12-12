import { useMemo, useState } from "react";
import { useFinancialStore, todayLocalString, selectableEntryAccounts } from "@asset-simulator/shared";
import type { RecurrenceFrequency, RecurringTransaction } from "@asset-simulator/shared";
import { TextInput } from "@mobile-components/TextInput";
import { DateInput } from "@mobile-components/DateInput";
import { NumericInput } from "@mobile-components/NumericInput";
import { SelectInput } from "@mobile-components/SelectInput";
import { CommonButton } from "@mobile-components/CommonButton";
import { Dialog } from "@mobile-components/Dialog";
import { List, ListItem, ListEmpty } from "@mobile-components/List";
import { OverflowMenu } from "@mobile-components/OverflowMenu";
import { Fab } from "@mobile-components/Fab";
import { useFeedback } from "@mobile-components/Feedback";
import { AmountText } from "./AmountText";

const PLACEHOLDER = { label: "選択してください", value: "" };

const frequencyOptions: { label: string; value: RecurrenceFrequency }[] = [
  { label: "月次", value: "monthly" },
  { label: "年次", value: "yearly" },
  { label: "都度", value: "free" },
];

/** 一覧の 2 行目に出す実行タイミング（例: 毎月 25 日） */
function scheduleText(item: RecurringTransaction): string {
  switch (item.frequency) {
    case "monthly":
      return `毎月 ${item.dateOfMonth} 日`;
    case "yearly": {
      const [m, d] = (item.dateOfYear ?? "").split("-").map(Number);
      return m && d ? `毎年 ${m} 月 ${d} 日` : "毎年";
    }
    case "daily":
      return "毎日";
    case "weekly":
      return "毎週";
    default:
      return "都度";
  }
}

export function RecurringTransactionCard() {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const regularJournalEntries = useFinancialStore((s) => s.regularJournalEntries);
  const addRegularJournalEntry = useFinancialStore((s) => s.addRegularJournalEntry);
  const updateRegularJournalEntry = useFinancialStore((s) => s.updateRegularJournalEntry);
  const deleteRegularJournalEntry = useFinancialStore((s) => s.deleteRegularJournalEntry);
  const executeRegularJournalEntry = useFinancialStore((s) => s.executeRegularJournalEntry);
  const executeDueRegularJournalEntries = useFinancialStore((s) => s.executeDueRegularJournalEntries);

  const { notify, confirm } = useFeedback();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // 編集中の定期取引。null の場合は新規作成
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(() => todayLocalString());
  const [frequency, setFrequency] = useState<RecurrenceFrequency>("monthly");
  const [dateOfMonth, setDateOfMonth] = useState(1);
  const [dateOfYear, setDateOfYear] = useState("01-01");
  const [debitAccountId, setDebitAccountId] = useState("");
  const [creditAccountId, setCreditAccountId] = useState("");
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);

  const openDialog = (item?: RecurringTransaction) => {
    setEditing(item ?? null);
    setName(item?.name ?? "");
    // 摘要が取引名称と同じ場合は未入力扱いにする（保存時に取引名称で補完される）
    setDescription(item && item.description !== item.name ? item.description ?? "" : "");
    setStartDate(item?.startDate ?? todayLocalString());
    setFrequency(item?.frequency ?? "monthly");
    setDateOfMonth(item?.dateOfMonth ?? 1);
    setDateOfYear(item?.dateOfYear ?? "01-01");
    setDebitAccountId(item?.debitAccountId ?? "");
    setCreditAccountId(item?.creditAccountId ?? "");
    setAmount(item?.amount ?? 0);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
  };

  // 「入力時に非表示」の科目は選択肢から外す（選択済みの科目は残す）
  const accountOptions = useMemo(
    () => [
      PLACEHOLDER,
      ...selectableEntryAccounts(journalAccounts, [debitAccountId, creditAccountId]).map((acc) => ({ label: acc.name, value: acc.id })),
    ],
    [journalAccounts, debitAccountId, creditAccountId]
  );
  const accountName = useMemo(() => {
    const map: Record<string, string> = {};
    journalAccounts.forEach((acc) => {
      map[acc.id] = acc.name;
    });
    return map;
  }, [journalAccounts]);

  const saveRecurring = async () => {
    if (!name) {
      notify("取引名称を入力してください");
      return;
    }
    if (!debitAccountId) {
      notify("借方勘定科目を選択してください");
      return;
    }
    if (!creditAccountId || creditAccountId === debitAccountId) {
      notify("貸方勘定科目を選択してください（借方と異なる科目）");
      return;
    }
    if (!amount || amount <= 0) {
      notify("金額を正しく入力してください");
      return;
    }
    if (frequency === "monthly" && (dateOfMonth < 1 || dateOfMonth > 31)) {
      notify("月次の場合は実行日(1〜31)を入力してください");
      return;
    }
    if (frequency === "yearly" && !/^\d{2}-\d{2}$/.test(dateOfYear)) {
      notify("年次の場合は実行日(MM-DD)を入力してください");
      return;
    }

    setBusy(true);
    try {
      const fields = {
        name,
        description: description.trim() || name,
        debitAccountId,
        creditAccountId,
        amount,
        frequency,
        startDate,
        dateOfMonth,
        dateOfYear,
      };
      if (editing) {
        await updateRegularJournalEntry({ ...editing, ...fields });
        notify("定期取引を更新しました");
      } else {
        const entry: Omit<RecurringTransaction, "id"> = { ...fields, holidayDivOfMonth: "none", user_id: "" };
        await addRegularJournalEntry(entry);
        notify("定期取引を登録しました");
      }
      closeDialog();
    } catch (error) {
      console.error("Failed to add regular journal entry:", error);
      notify("定期取引の保存に失敗しました。通信を確認してください。");
    } finally {
      setBusy(false);
    }
  };

  const runDue = async () => {
    setBusy(true);
    try {
      const result = await executeDueRegularJournalEntries();
      notify(`期限到来の定期取引を ${result.executed} 件実行しました`);
    } catch (error) {
      console.error("Failed to execute due regular journal entries:", error);
      notify("期限到来分の実行に失敗しました。");
    } finally {
      setBusy(false);
    }
  };

  const runOne = async (item: RecurringTransaction) => {
    const ok = await confirm({
      title: `「${item.name}」を今日の日付で実行しますか？`,
      message: `¥${item.amount.toLocaleString()} の取引を登録します。`,
      confirmLabel: "実行",
    });
    if (!ok) return;
    await executeRegularJournalEntry(item);
  };

  const removeOne = async (item: RecurringTransaction) => {
    const ok = await confirm({ title: `「${item.name}」を削除しますか？`, confirmLabel: "削除", destructive: true });
    if (!ok) return;
    await deleteRegularJournalEntry(item);
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 14, color: "var(--mui-palette-text-secondary)" }}>{regularJournalEntries.length} 件登録されています</span>
        <CommonButton label={busy ? "実行中..." : "期限到来分を実行"} colorVariant="secondary" sizeVariant="S" fontSize="S" disabled={busy} onClick={runDue} />
      </div>
      <List>
        {regularJournalEntries.length === 0 && <ListEmpty>登録された定期取引はありません。右下の「定期取引を追加」から登録できます。</ListEmpty>}
        {regularJournalEntries.map((item, index) => (
          <ListItem
            key={item.id}
            primary={item.name}
            secondary={`${scheduleText(item)} ・ ${accountName[item.debitAccountId] ?? item.debitAccountId} → ${accountName[item.creditAccountId] ?? item.creditAccountId}`}
            onClick={() => openDialog(item)}
            noDivider={index === regularJournalEntries.length - 1}
            trailing={
              <>
                <AmountText value={item.amount} />
                <OverflowMenu
                  label={`${item.name} の操作`}
                  items={[
                    { label: "編集", onClick: () => openDialog(item) },
                    { label: "今すぐ実行", onClick: () => runOne(item) },
                    { label: "削除", onClick: () => removeOne(item), destructive: true },
                  ]}
                />
              </>
            }
          />
        ))}
      </List>
      <Fab label="定期取引を追加" onClick={() => openDialog()} />

      <Dialog isOpen={isDialogOpen} onClose={closeDialog} title={editing ? "定期取引の編集" : "定期取引の追加"}>
        <div style={{ display: "grid", gap: 20 }}>
          <TextInput label="取引名称" placeholder="例: 家賃" value={name} onChange={setName} sizeVariant="Full" />
          <TextInput label="摘要（未入力時は取引名称）" value={description} onChange={setDescription} sizeVariant="Full" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <SelectInput
              label="周期"
              options={frequencyOptions}
              value={frequency}
              onChange={(v) => setFrequency(v as RecurrenceFrequency)}
              sizeVariant="Full"
            />
            {frequency === "monthly" && (
              <NumericInput label="実行日（1〜31）" value={dateOfMonth} min={1} max={31} onBlur={setDateOfMonth} sizeVariant="Full" />
            )}
            {frequency === "yearly" && (
              <TextInput label="実行日（MM-DD）" placeholder="01-01" value={dateOfYear} onChange={setDateOfYear} sizeVariant="Full" />
            )}
          </div>
          <DateInput label="開始日" value={startDate} onChange={setStartDate} sizeVariant="Full" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <SelectInput label="借方" options={accountOptions} value={debitAccountId} onChange={setDebitAccountId} sizeVariant="Full" />
            <SelectInput label="貸方" options={accountOptions} value={creditAccountId} onChange={setCreditAccountId} sizeVariant="Full" />
          </div>
          <NumericInput label="金額" value={amount} unit="円" onBlur={setAmount} sizeVariant="Full" />
          <CommonButton
            label={busy ? (editing ? "更新中..." : "登録中...") : editing ? "更新" : "登録"}
            sizeVariant="Full"
            disabled={busy}
            onClick={saveRecurring}
          />
        </div>
      </Dialog>
    </>
  );
}
