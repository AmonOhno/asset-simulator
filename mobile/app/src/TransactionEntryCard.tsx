import { useEffect, useMemo, useState } from "react";
import { useFinancialStore, fetchFrequentEntrySets, todayLocalString, selectableEntryAccounts } from "@asset-simulator/shared";
import type { CalendarJournalEntry, FrequentEntrySet } from "@asset-simulator/shared";
import { DateInput } from "@mobile-components/DateInput";
import { TextInput } from "@mobile-components/TextInput";
import { SelectInput } from "@mobile-components/SelectInput";
import { NumericInput } from "@mobile-components/NumericInput";
import { CommonButton } from "@mobile-components/CommonButton";
import { useFeedback } from "@mobile-components/Feedback";

interface TransactionEntryCardProps {
  selectedDate?: string | null;
  /** 指定された場合は編集モードになり、登録の代わりに更新を行う */
  entry?: CalendarJournalEntry | null;
  onEntryAdded?: () => void;
  onEntryUpdated?: () => void;
}

const PLACEHOLDER = { label: "選択してください", value: "" };

const labelStyle = { fontSize: 14, color: "var(--mui-palette-text-secondary)" } as const;

export default function TransactionEntryCard({
  selectedDate,
  entry,
  onEntryAdded,
  onEntryUpdated,
}: TransactionEntryCardProps) {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const addJournalEntry = useFinancialStore((s) => s.addJournalEntry);
  const updateJournalEntry = useFinancialStore((s) => s.updateJournalEntry);
  const fetchJournalAccounts = useFinancialStore((s) => s.fetchJournalAccounts);

  const isEditMode = entry != null;

  const { notify } = useFeedback();
  const [date, setDate] = useState(
    () => entry?.date ?? selectedDate ?? todayLocalString()
  );
  const [description, setDescription] = useState(() => entry?.description ?? "");
  const [debitAccountId, setDebitAccountId] = useState(() => entry?.debitAccountId ?? "");
  const [creditAccountId, setCreditAccountId] = useState(() => entry?.creditAccountId ?? "");
  const [amount, setAmount] = useState(() => entry?.amount ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [count, setCount] = useState(0);
  // NumericInput は内部 state を持つため、サジェスト適用時は key を変えて再マウントし表示値を反映する
  const [amountFieldKey, setAmountFieldKey] = useState(0);
  const [suggestions, setSuggestions] = useState<FrequentEntrySet[]>([]);

  // 「入力時に非表示」の科目は選択肢から外す（選択済みの科目は残す）
  const accountOptions = useMemo(
    () => [
      PLACEHOLDER,
      ...selectableEntryAccounts(journalAccounts, [debitAccountId, creditAccountId]).map((acc) => ({ label: acc.name, value: acc.id })),
    ],
    [journalAccounts, debitAccountId, creditAccountId]
  );

  const accountNameById = useMemo(
    () => new Map(journalAccounts.map((acc) => [acc.id, acc.name])),
    [journalAccounts]
  );

  // 新規登録モードでは、直近の仕訳から「よく使う取引入力値セット」を取得してサジェストする。
  // 登録のたびに（count 変化で）再取得し、交通費の行きを入力した直後に帰りの候補を表示する
  useEffect(() => {
    if (isEditMode) return;
    let isMounted = true;
    fetchFrequentEntrySets().then((sets) => {
      if (isMounted) setSuggestions(sets);
    });
    return () => {
      isMounted = false;
    };
  }, [isEditMode, count]);

  const applySuggestion = (suggestion: FrequentEntrySet) => {
    setDescription(suggestion.description);
    setDebitAccountId(suggestion.debitAccountId);
    setCreditAccountId(suggestion.creditAccountId);
    setAmount(suggestion.amount);
    setAmountFieldKey((prev) => prev + 1);
  };

  const validate = () => {
    if (!date) {
      notify("日付を入力してください");
      return false;
    }
    if (!description) {
      notify("摘要を入力してください");
      return false;
    }
    if (!debitAccountId) {
      notify("借方勘定科目を選択してください");
      return false;
    }
    if (!creditAccountId || creditAccountId === debitAccountId) {
      notify("貸方勘定科目を選択してください（借方と異なる科目）");
      return false;
    }
    if (!amount) {
      notify("金額を入力してください（0 以外）");
      return false;
    }
    return true;
  };

  const registerEntry = async () => {
    if (!validate()) return;

    setSubmitting(true);
    try {
      await addJournalEntry({ date, description, debitAccountId, creditAccountId, amount, user_id: "" });
      // 変更したリソースのみリフレッシュ（勘定科目の残高更新）
      await fetchJournalAccounts();
      notify("取引を登録しました");
      onEntryAdded?.();
      setDescription("");
      setAmount(0);
      setAmountFieldKey((prev) => prev + 1);
      setCount((prev) => prev + 1);
    } catch (error) {
      console.error("Failed to register journal entry:", error);
      notify("取引の登録に失敗しました。通信を確認してください。");
    } finally {
      setSubmitting(false);
    }
  };

  const updateEntry = async () => {
    if (!entry || !validate()) return;

    setSubmitting(true);
    try {
      await updateJournalEntry({
        id: entry.id,
        date,
        description,
        debitAccountId,
        creditAccountId,
        amount,
        user_id: entry.userId,
      });
      // 変更したリソースのみリフレッシュ（勘定科目の残高更新）
      await fetchJournalAccounts();
      notify("取引を更新しました");
      onEntryUpdated?.();
    } catch (error) {
      console.error("Failed to update journal entry:", error);
      notify("取引の更新に失敗しました。通信を確認してください。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {!isEditMode && suggestions.length > 0 && (
        <div style={{ display: "grid", gap: 8 }}>
          <div style={labelStyle}>よく使う入力（タップで入力欄に反映）</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {suggestions.map((s) => (
              <button
                key={`${s.isReturnTrip ? "return" : "frequent"}-${s.description}-${s.debitAccountId}-${s.creditAccountId}-${s.amount}`}
                type="button"
                onClick={() => applySuggestion(s)}
                style={{
                  // MUI Chip（variant="outlined"・color="primary"）準拠
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 2,
                  padding: "6px 12px",
                  borderRadius: 16,
                  border: "1px solid var(--mui-palette-primary-main)",
                  background: "rgba(var(--mui-palette-primary-mainChannel) / 0.08)",
                  color: "var(--mui-palette-text-primary)",
                  fontSize: 13,
                  textAlign: "left",
                }}
              >
                <span style={{ fontWeight: 500 }}>
                  {s.isReturnTrip && (
                    <span
                      style={{
                        marginRight: 4,
                        padding: "0 6px",
                        borderRadius: 8,
                        background: "var(--mui-palette-primary-main)",
                        color: "var(--mui-palette-primary-contrastText)",
                        fontSize: 11,
                      }}
                    >
                      帰り
                    </span>
                  )}
                  {s.description} ¥{s.amount.toLocaleString()}
                </span>
                <span style={{ fontSize: 11, color: "var(--mui-palette-text-secondary)" }}>
                  {accountNameById.get(s.debitAccountId) ?? "不明"} / {accountNameById.get(s.creditAccountId) ?? "不明"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <DateInput label="日付" value={date} onChange={setDate} sizeVariant="Full" />
      <TextInput label="摘要" placeholder="例: コンビニ軽食" value={description} onChange={setDescription} sizeVariant="Full" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <SelectInput label="借方" options={accountOptions} value={debitAccountId} onChange={setDebitAccountId} sizeVariant="Full" />
        <SelectInput label="貸方" options={accountOptions} value={creditAccountId} onChange={setCreditAccountId} sizeVariant="Full" />
      </div>
      <NumericInput
        key={amountFieldKey}
        label="金額"
        value={amount}
        unit="円"
        placeholder="0"
        allowNegative
        onBlur={setAmount}
        sizeVariant="Full"
      />
      <CommonButton
        label={isEditMode ? (submitting ? "更新中..." : "更新") : submitting ? "登録中..." : "登録"}
        sizeVariant="Full"
        disabled={submitting}
        onClick={isEditMode ? updateEntry : registerEntry}
      />
    </div>
  );
}
