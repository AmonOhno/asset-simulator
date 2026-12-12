import { useEffect, useId, useMemo, useState } from "react";
import { useFinancialStore, fetchCalendarJournalEntries, formatDateLocal } from "@asset-simulator/shared";
import type { CalendarJournalEntry } from "@asset-simulator/shared";
import { SelectInput } from "@mobile-components/SelectInput";
import { Section } from "@mobile-components/Section";
import { IconButton } from "@mobile-components/IconButton";
import { materialIconPaths } from "@mobile-components/icons";
import { List, ListItem, ListEmpty } from "@mobile-components/List";
import { OverflowMenu } from "@mobile-components/OverflowMenu";
import { useFeedback } from "@mobile-components/Feedback";
import { AmountText } from "./AmountText";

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
  const { notify, confirm } = useFeedback();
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
    const ok = await confirm({
      title: "この取引を削除しますか？",
      message: `${entry.description}（¥${entry.amount.toLocaleString()}）`,
      confirmLabel: "削除",
      destructive: true,
    });
    if (!ok) return;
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
      notify("取引を削除しました");
    } catch {
      notify("削除に失敗しました");
    }
  };

  const [, selMonth, selDay] = selected.split("-").map(Number);

  return (
    <>
      <Section>
        {/* 月の切り替え（MUI DateCalendar のヘッダー相当） */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: -8 }}>
          <IconButton icon={materialIconPaths.chevronLeft} label="前月" edge="start" onClick={() => setMonthOffset((prev) => prev - 1)} />
          <div style={{ fontWeight: 500, fontSize: "1rem" }}>{formatMonthLabel(currentMonth)}</div>
          <IconButton icon={materialIconPaths.chevronRight} label="次月" edge="end" onClick={() => setMonthOffset((prev) => prev + 1)} />
        </div>
        <div style={{ margin: "12px 0 8px" }}>
          <SelectInput
            id={accountFilterId}
            label="勘定科目で絞り込み"
            options={accountOptions}
            value={activeAccountFilter}
            onChange={setAccountFilter}
            sizeVariant="Full"
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: 4, justifyItems: "center" }}>
          {getWeekdayLabels().map((label) => (
            <div key={label} style={{ width: 40, lineHeight: "40px", textAlign: "center", color: "var(--mui-palette-text-secondary)", fontSize: 12 }}>
              {label}
            </div>
          ))}
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`blank-${i}`} />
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
                aria-label={`${date.getMonth() + 1}月${date.getDate()}日${dayTransactionCount > 0 ? `（取引 ${dayTransactionCount} 件）` : ""}`}
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedDate(iso);
                  onDateSelect?.(iso);
                }}
                onDoubleClick={() => onDateDoubleClick?.(iso)}
                style={{
                  // MUI PickersDay 準拠: 40px の円。今日は輪郭線、選択日は主色で塗りつぶし
                  width: 40,
                  height: 40,
                  padding: 0,
                  borderRadius: "50%",
                  border: isToday && !isSelected ? "1px solid var(--mui-palette-text-secondary)" : "1px solid transparent",
                  background: isSelected ? "var(--mui-palette-primary-main)" : "transparent",
                  color: isSelected ? "var(--mui-palette-primary-contrastText)" : "var(--mui-palette-text-primary)",
                  fontSize: "0.875rem",
                  fontWeight: isSelected ? 500 : 400,
                  position: "relative",
                }}
              >
                {date.getDate()}
                {dayTransactionCount > 0 && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      bottom: 4,
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: 4,
                      height: 4,
                      borderRadius: "50%",
                      background: isSelected ? "var(--mui-palette-primary-contrastText)" : "var(--mui-palette-primary-main)",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={`${selMonth}月${selDay}日の取引（${filteredEntries.length}件）`} disablePadding>
        <List flat>
          {filteredEntries.length === 0 && (
            <ListEmpty>
              {activeAccountFilter === ALL_ACCOUNTS
                ? "この日の取引はありません。右下の「取引を追加」から登録できます。"
                : "選択中の勘定科目に該当する取引はこの日にありません。"}
            </ListEmpty>
          )}
          {filteredEntries.map((entry, index) => (
            <ListItem
              key={entry.id}
              primary={entry.description}
              secondary={`${entry.debitAccountName} → ${entry.creditAccountName}`}
              onClick={() => onEditEntry?.(entry)}
              noDivider={index === filteredEntries.length - 1}
              trailing={
                <>
                  <AmountText value={entry.amount} />
                  <OverflowMenu
                    label={`${entry.description} の操作`}
                    items={[
                      { label: "編集", onClick: () => onEditEntry?.(entry) },
                      { label: "削除", onClick: () => handleDelete(entry), destructive: true },
                    ]}
                  />
                </>
              }
            />
          ))}
        </List>
      </Section>
    </>
  );
}
