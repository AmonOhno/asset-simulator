import { useEffect, useId, useMemo, useState } from "react";
import { useFinancialStore, fetchCalendarJournalEntries, formatDateLocal } from "@asset-simulator/shared";
import type { CalendarJournalEntry } from "@asset-simulator/shared";
import { Card, CardBodyHead, CardBodyMain } from "@mobile-components/Card";
import { CommonButton } from "@mobile-components/CommonButton";
import { SelectInput } from "@mobile-components/SelectInput";

interface CalendarCardProps {
  onDateDoubleClick?: (date: string) => void;
  onDateSelect?: (date: string) => void;
  /** 取引リストの「編集」押下時に呼ばれる（新規入力と同じダイアログで編集する） */
  onEditEntry?: (entry: CalendarJournalEntry) => void;
  /** 値が変わると当月の取引を再取得する（取引登録後の即時反映用） */
  refreshSignal?: number;
  onEntryChanged?: () => void;
}

const fmt = formatDateLocal;

/** 勘定科目フィルタ未選択（すべて表示）を表す値 */
const ALL_ACCOUNTS = "";

function getMonthDays(year: number, month: number) {
  const end = new Date(year, month + 1, 0);
  const days = [];
  for (let day = 1; day <= end.getDate(); day += 1) {
    days.push(new Date(year, month, day));
  }
  return days;
}

function formatMonthLabel(date: Date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

function getWeekdayLabels() {
  return ["日", "月", "火", "水", "木", "金", "土"];
}

export default function CalendarCard({ onDateDoubleClick, onDateSelect, onEditEntry, refreshSignal, onEntryChanged }: CalendarCardProps) {
  const deleteJournalEntry = useFinancialStore((s) => s.deleteJournalEntry);
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);

  const [monthOffset, setMonthOffset] = useState(0);
  const today = new Date();
  const currentMonth = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const [selectedDate, setSelectedDate] = useState(() => fmt(today));
  const [entries, setEntries] = useState<CalendarJournalEntry[]>([]);
  /** 勘定科目フィルタ（借方・貸方のどちらかが一致する取引を表示） */
  const [accountFilter, setAccountFilter] = useState<string>(ALL_ACCOUNTS);
  const accountFilterId = useId();

  const monthStart = fmt(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1));
  const monthEnd = fmt(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0));

  const refreshEntries = async () => {
    const rows = await fetchCalendarJournalEntries(monthStart, monthEnd);
    setEntries(rows);
  };

  useEffect(() => {
    let isMounted = true;
    fetchCalendarJournalEntries(monthStart, monthEnd).then((rows) => {
      if (isMounted) setEntries(rows);
    });
    return () => {
      isMounted = false;
    };
  }, [monthStart, monthEnd, refreshSignal]);

  const days = getMonthDays(currentMonth.getFullYear(), currentMonth.getMonth());
  const firstWeekday = currentMonth.getDay();
  const selected = selectedDate;

  const accountOptions = useMemo(
    () => [
      { label: "すべて", value: ALL_ACCOUNTS },
      ...journalAccounts.map((acc) => ({ label: acc.name, value: acc.id })),
    ],
    [journalAccounts]
  );

  // 選択中の科目が削除された場合はフィルタ未選択として扱う
  const activeAccountFilter =
    accountFilter !== ALL_ACCOUNTS && journalAccounts.some((acc) => acc.id === accountFilter)
      ? accountFilter
      : ALL_ACCOUNTS;

  const accountFilteredEntries = useMemo(() => {
    if (activeAccountFilter === ALL_ACCOUNTS) return entries;
    return entries.filter(
      (e) => e.debitAccountId === activeAccountFilter || e.creditAccountId === activeAccountFilter
    );
  }, [entries, activeAccountFilter]);

  const countByDate = useMemo(() => {
    const map: Record<string, number> = {};
    accountFilteredEntries.forEach((e) => {
      map[e.date] = (map[e.date] ?? 0) + 1;
    });
    return map;
  }, [accountFilteredEntries]);

  const filteredEntries = useMemo(
    () => accountFilteredEntries.filter((e) => e.date === selected),
    [accountFilteredEntries, selected]
  );

  const handleDelete = async (entry: CalendarJournalEntry) => {
    if (!confirm("この取引を削除しますか？")) return;
    try {
      await deleteJournalEntry({
        id: entry.id,
        date: entry.date,
        description: entry.description,
        debitAccountId: entry.debitAccountId,
        creditAccountId: entry.creditAccountId,
        amount: entry.amount,
        user_id: entry.userId,
      });
      await refreshEntries();
      onEntryChanged?.();
    } catch {
      alert("削除に失敗しました");
    }
  };

  return (
    <Card
      title="取引カレンダー"
      subInfo={`選択日: ${selected} (${filteredEntries.length}件)`}
      isExpanded
      onToggle={() => undefined}
    >
      <CardBodyHead>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setMonthOffset((prev) => prev - 1)}
            style={{
              border: "1px solid var(--mui-palette-primary-main)",
              borderRadius: 4,
              padding: "8px 12px",
              background: "var(--mui-palette-background-paper)",
              color: "var(--mui-palette-primary-main)",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            前月
          </button>
          <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.3, textAlign: "center", flex: 1 }}>
            {formatMonthLabel(currentMonth)}
          </div>
          <button
            type="button"
            onClick={() => setMonthOffset((prev) => prev + 1)}
            style={{
              border: "1px solid var(--mui-palette-primary-main)",
              borderRadius: 4,
              padding: "8px 12px",
              background: "var(--mui-palette-background-paper)",
              color: "var(--mui-palette-primary-main)",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            次月
          </button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
          <label htmlFor={accountFilterId} style={{ fontSize: 14, color: "var(--mui-palette-text-secondary)", whiteSpace: "nowrap" }}>
            勘定科目
          </label>
          <div style={{ flex: 1, minWidth: 0 }}>
            <SelectInput
              id={accountFilterId}
              options={accountOptions}
              value={activeAccountFilter}
              onChange={setAccountFilter}
              sizeVariant="Full"
              fontSize="S"
            />
          </div>
        </div>
      </CardBodyHead>
      <CardBodyMain>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: 8,
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          {getWeekdayLabels().map((label) => (
            <div key={label} style={{ color: "var(--mui-palette-text-secondary)", fontSize: 13, fontWeight: 700 }}>
              {label}
            </div>
          ))}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: 8,
          }}
        >
          {Array.from({ length: firstWeekday }).map((_, index) => (
            <div key={`blank-${index}`} />
          ))}
          {days.map((date) => {
            const iso = fmt(date);
            const isToday = iso === fmt(today);
            const isSelected = iso === selected;
            const dayTransactionCount = countByDate[iso] ?? 0;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => {
                  setSelectedDate(iso);
                  onDateSelect?.(iso);
                }}
                onDoubleClick={() => onDateDoubleClick?.(iso)}
                style={{
                  border: isSelected ? "1px solid var(--mui-palette-primary-main)" : "1px solid var(--mui-palette-outlined-border)",
                  borderRadius: 12,
                  padding: "12px 0",
                  background: isSelected ? "var(--mui-palette-primary-main)" : isToday ? "rgba(var(--mui-palette-primary-mainChannel) / 0.08)" : "var(--mui-palette-background-paper)",
                  color: isSelected ? "var(--mui-palette-primary-contrastText)" : "var(--mui-palette-text-primary)",
                  cursor: "pointer",
                  position: "relative",
                }}
              >
                {date.getDate()}
                {dayTransactionCount > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: 2,
                      right: 2,
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: isSelected ? "var(--mui-palette-primary-contrastText)" : "var(--mui-palette-primary-main)",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: 16, fontSize: 14, color: "var(--mui-palette-text-secondary)" }}>
          {filteredEntries.length === 0 ? (
            <div style={{ color: "var(--mui-palette-text-disabled)", fontSize: 13 }}>
              {activeAccountFilter === ALL_ACCOUNTS
                ? "この日の取引はありません。日付をダブルタップして登録できます。"
                : "選択中の勘定科目に該当する取引はこの日にありません。"}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {filteredEntries.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 8,
                    padding: "8px 4px",
                    borderBottom: "1px solid var(--mui-palette-divider)",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0, width: 0, overflow: "hidden" }}>
                    <div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.description}</div>
                    <div style={{ color: "var(--mui-palette-text-secondary)", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.debitAccountName} → {entry.creditAccountName}</div>
                    <div style={{ color: "var(--mui-palette-text-secondary)", fontSize: 13 }}>¥{entry.amount.toLocaleString()}</div>
                  </div>
                  <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                    <CommonButton label="編集" sizeVariant="S" fontSize="S" colorVariant="secondary" onClick={() => onEditEntry?.(entry)} />
                    <CommonButton label="削除" sizeVariant="S" fontSize="S" colorVariant="secondary" onClick={() => handleDelete(entry)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardBodyMain>
    </Card>
  );
}
