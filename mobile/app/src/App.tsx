import { useState, useRef, useEffect, useMemo } from "react";
import {
  useAuthStore,
  useFinancialStore,
  useEventsStore,
  fetchProfitLoss,
  fetchBalanceSheet,
  formatDateLocal,
} from "@asset-simulator/shared";
import type { ProfitLossView, BalanceSheetView, CalendarJournalEntry } from "@asset-simulator/shared";
import "./App.css";
import CalendarCard from "./CalendarCard";
import TransactionEntryCard from "./TransactionEntryCard";
import { JournalExportCard } from "./JournalExportCard";
import { JournalImportCard } from "./JournalImportCard";
import { RecurringTransactionCard } from "./RecurringTransactionCard";
import { AccountMasterCard } from "./AccountMasterCard";
import { GoalCard } from "./GoalCard";
import { ProfitLossStatementCard } from "./ProfitLossStatementCard";
import { BalanceSheetCard } from "./BalanceSheetCard";
import { PanelButton } from "@mobile-components/PanelButton";
import { Dialog } from "@mobile-components/Dialog";
import { Section } from "@mobile-components/Section";
import { TopAppBar } from "@mobile-components/TopAppBar";
import { OverflowMenu } from "@mobile-components/OverflowMenu";
import { Fab } from "@mobile-components/Fab";
import { FeedbackProvider } from "@mobile-components/Feedback";
import { PeriodSelector } from "@mobile-components/PeriodSelector";
import { BottomNavigation, MaterialIcon, materialIconPaths, type BottomNavigationItem } from "@mobile-components/BottomNavigation";
import { computePeriodRange, DEFAULT_PERIOD_SETTINGS, type PeriodPreset, type PeriodSettings } from "@mobile-components/periodSelector.utils";
import LoginScreen from "./LoginScreen";

type TabId = "transaction" | "pl-bs" | "recurring" | "accounts";

/** トップアプリバーに表示する画面名 */
const tabTitle: Record<TabId, string> = {
  transaction: "取引",
  "pl-bs": "PL/BS",
  recurring: "定期取引",
  accounts: "勘定科目",
};

const tabs: BottomNavigationItem<TabId>[] = [
  { value: "transaction", label: "取引", icon: <MaterialIcon path={materialIconPaths.calendarMonth} /> },
  { value: "pl-bs", label: "PL/BS", icon: <MaterialIcon path={materialIconPaths.assessment} /> },
  { value: "recurring", label: "定期取引", icon: <MaterialIcon path={materialIconPaths.autorenew} /> },
  { value: "accounts", label: "勘定科目", icon: <MaterialIcon path={materialIconPaths.listAlt} /> },
];

function getDefaultDates() {
  const now = new Date();
  // PL の期間初期値は「月単位・開始日 25 日」（例: 2026/06/25〜2026/07/24）
  const plRange = computePeriodRange("month", DEFAULT_PERIOD_SETTINGS, now)!;
  return {
    plStart: plRange.startDate,
    plEnd: plRange.endDate,
    bsAsOf: formatDateLocal(now),
  };
}

const defaults = getDefaultDates();

function App() {
  const { session, client, setSession, refreshSession, signOut } = useAuthStore();
  const fetchJournalAccounts = useFinancialStore((s) => s.fetchJournalAccounts);
  const fetchRegularJournalEntries = useFinancialStore((s) => s.fetchRegularJournalEntries);
  const fetchEvents = useEventsStore((s) => s.fetchEvents);

  // 認証状態の監視
  useEffect(() => {
    let isMounted = true;

    refreshSession().then((currentSession) => {
      if (isMounted) setSession(currentSession);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) setSession(nextSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [client, setSession, refreshSession]);

  // ログイン時の初回データ取得
  const hasFetchedRef = useRef(false);
  useEffect(() => {
    if (!session) return;
    if (!hasFetchedRef.current) {
      fetchJournalAccounts();
      fetchRegularJournalEntries();
      hasFetchedRef.current = true;
    }
    fetchEvents();
  }, [session, fetchEvents, fetchJournalAccounts, fetchRegularJournalEntries]);

  const [activeTab, setActiveTab] = useState<TabId>("transaction");
  // タブを切り替えたら先頭から表示する（スクロール領域は全タブ共通のため）
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [activeTab]);
  const [entryDialogDate, setEntryDialogDate] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<CalendarJournalEntry | null>(null);
  const [entriesVersion, setEntriesVersion] = useState(0);
  const [isImportOpen, setIsImportOpen] = useState(false);
  // 取り込みの登録中は、結果を見逃さないようダイアログを閉じさせない
  const [isImportSaving, setIsImportSaving] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const [plStartDate, setPlStartDate] = useState(defaults.plStart);
  const [plEndDate, setPlEndDate] = useState(defaults.plEnd);
  const [bsAsOfDate, setBsAsOfDate] = useState(defaults.bsAsOf);

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("month");
  const [periodSettings, setPeriodSettings] = useState<PeriodSettings>(DEFAULT_PERIOD_SETTINGS);

  const [plRows, setPlRows] = useState<ProfitLossView[]>([]);
  const [bsRows, setBsRows] = useState<BalanceSheetView[]>([]);

  // 各パネルのサマリーリストの表示/非表示
  const [isProfitOpen, setIsProfitOpen] = useState(false);
  const [isNetAssetsOpen, setIsNetAssetsOpen] = useState(false);

  // PL/BS ビューはサーバー集計を取得（日付変更・取引登録時に再取得）
  useEffect(() => {
    if (!session) return;
    let isMounted = true;
    fetchProfitLoss(plStartDate, plEndDate).then((rows) => {
      if (isMounted) setPlRows(rows);
    });
    return () => {
      isMounted = false;
    };
  }, [session, plStartDate, plEndDate, entriesVersion]);

  useEffect(() => {
    if (!session) return;
    let isMounted = true;
    fetchBalanceSheet(bsAsOfDate).then((rows) => {
      if (isMounted) setBsRows(rows);
    });
    return () => {
      isMounted = false;
    };
  }, [session, bsAsOfDate, entriesVersion]);

  const profit = useMemo(() => {
    const revenue = plRows.filter((r) => r.category === "Revenue").reduce((s, r) => s + r.sumAmount, 0);
    const expense = plRows.filter((r) => r.category === "Expense").reduce((s, r) => s + r.sumAmount, 0);
    return revenue - expense;
  }, [plRows]);

  const netAssets = useMemo(() => {
    const assets = bsRows.filter((r) => r.category === "Asset").reduce((s, r) => s + r.sumAmount, 0);
    const liabilities = bsRows.filter((r) => r.category === "Liability").reduce((s, r) => s + r.sumAmount, 0);
    return assets - liabilities;
  }, [bsRows]);

  // 支出目標（月次）の対象期間。ダッシュボードの月次指定期間と同期する:
  // 月単位プリセット選択中は表示中の期間そのもの、それ以外は期間設定（開始日・休日ずらし）に基づく現在の月次期間。
  const goalMonthRange = useMemo(() => {
    if (periodPreset === "month") return { startDate: plStartDate, endDate: plEndDate };
    return computePeriodRange("month", periodSettings)!;
  }, [periodPreset, plStartDate, plEndDate, periodSettings]);

  // ダッシュボード最上部の期間指定。
  // PL は指定期間、BS の基準日は期間の終了日に同期し、各パネルの金額表示を更新する。
  const handleDashboardPeriodChange = (startDate: string, endDate: string) => {
    setPlStartDate(startDate);
    setPlEndDate(endDate);
    setBsAsOfDate(endDate);
  };

  // 取引タブで選択中の日付（FAB「取引を追加」の初期日付に使う）
  const [selectedDate, setSelectedDate] = useState(defaults.bsAsOf);

  const openNewEntryDialog = (date: string) => {
    setEditingEntry(null);
    setEntryDialogDate(date);
  };

  const handleDateDoubleClick = (date: string) => {
    setEditingEntry(null);
    setEntryDialogDate(date);
  };

  const handleEditEntry = (entry: CalendarJournalEntry) => {
    setEntryDialogDate(null);
    setEditingEntry(entry);
  };

  const closeEntryDialog = () => {
    setEntryDialogDate(null);
    setEditingEntry(null);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "transaction":
        // CalendarCard は常時マウントするため renderContent の外側で描画する
        return <GoalCard monthRange={goalMonthRange} refreshSignal={entriesVersion} />;
      case "pl-bs":
        return (
          <>
            {/* 期間指定（PL 期間・BS 基準日を一括同期）。PL の内訳はこの期間で集計する */}
            <Section title="期間">
              <PeriodSelector
                range={{ startDate: plStartDate, endDate: plEndDate }}
                onChange={(r) => handleDashboardPeriodChange(r.startDate, r.endDate)}
                preset={periodPreset}
                onPresetChange={setPeriodPreset}
                settings={periodSettings}
                onSettingsChange={setPeriodSettings}
              />
            </Section>

            {/* 純利益パネル: タップで収益・費用の内訳を開閉 */}
            <PanelButton
              title="当期純利益"
              value={`¥${profit.toLocaleString()}`}
              subText={`${plStartDate} 〜 ${plEndDate}`}
              onClick={() => setIsProfitOpen((prev) => !prev)}
              isExpanded={isProfitOpen}
            />
            {isProfitOpen && <ProfitLossStatementCard rows={plRows} />}

            {/* 純資産パネル: タップで資産・負債の内訳を開閉 */}
            <PanelButton
              title="純資産合計"
              value={`¥${netAssets.toLocaleString()}`}
              subText={`基準日: ${bsAsOfDate}`}
              onClick={() => setIsNetAssetsOpen((prev) => !prev)}
              isExpanded={isNetAssetsOpen}
            />
            {isNetAssetsOpen && (
              <BalanceSheetCard appliedAsOfDate={bsAsOfDate} rows={bsRows} onApply={(d) => setBsAsOfDate(d)} />
            )}

          </>
        );
      case "recurring":
        return <RecurringTransactionCard />;
      case "accounts":
        return <AccountMasterCard />;
      default:
        return null;
    }
  };

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <FeedbackProvider>
      <main style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden", background: "var(--mui-palette-background-default)", color: "var(--mui-palette-text-primary)" }}>
        <TopAppBar
          title={tabTitle[activeTab]}
          actions={
            <OverflowMenu
              label="メニュー"
              color="inherit"
              items={[
                { label: "CSV一括取り込み", onClick: () => setIsImportOpen(true) },
                { label: "CSV出力", onClick: () => setIsExportOpen(true) },
                { label: "ログアウト", onClick: signOut },
              ]}
            />
          }
        />
        {/* 下端は FAB と重ならないよう余白を取る */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "16px 16px 96px" }}>
          {/* minmax(0, 1fr): 長い 1 行テキストで列幅が画面を越えないようにする */}
          <div style={{ maxWidth: 600, margin: "0 auto", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 16 }}>
            {/*
              CalendarCard は常時マウントし表示のみ切り替える。
              タブを移動して戻ったときに勘定科目フィルタ・表示中の月・選択日がリセットされるのを防ぐ。
            */}
            <div style={{ display: activeTab === "transaction" ? "grid" : "none", gridTemplateColumns: "minmax(0, 1fr)", gap: 16 }}>
              <CalendarCard
                onDateSelect={setSelectedDate}
                onDateDoubleClick={handleDateDoubleClick}
                onEditEntry={handleEditEntry}
                refreshSignal={entriesVersion}
                onEntryChanged={() => setEntriesVersion((v) => v + 1)}
              />
            </div>
            {renderContent()}
          </div>
        </div>
        {activeTab === "transaction" && <Fab label="取引を追加" onClick={() => openNewEntryDialog(selectedDate)} />}
        <BottomNavigation items={tabs} value={activeTab} onChange={setActiveTab} ariaLabel="画面切り替え" />
        <Dialog
          isOpen={entryDialogDate != null || editingEntry != null}
          onClose={closeEntryDialog}
          title={editingEntry ? "取引の編集" : "取引の追加"}
        >
          {editingEntry ? (
            <TransactionEntryCard
              key={editingEntry.id}
              entry={editingEntry}
              onEntryUpdated={() => {
                setEntriesVersion((v) => v + 1);
                closeEntryDialog();
              }}
            />
          ) : entryDialogDate ? (
            <TransactionEntryCard
              key={entryDialogDate}
              selectedDate={entryDialogDate}
              onEntryAdded={() => {
                setEntriesVersion((v) => v + 1);
                closeEntryDialog();
              }}
            />
          ) : null}
        </Dialog>
        <Dialog isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} title="CSV出力">
          <JournalExportCard />
        </Dialog>
        <Dialog
          isOpen={isImportOpen}
          onClose={() => {
            if (!isImportSaving) setIsImportOpen(false);
          }}
          title={isImportSaving ? "登録中（閉じずにお待ちください）" : "CSV一括取り込み"}
        >
          <JournalImportCard
            onSavingChange={setIsImportSaving}
            onImported={() => {
              setEntriesVersion((v) => v + 1);
              setIsImportOpen(false);
            }}
          />
        </Dialog>
      </main>
    </FeedbackProvider>
  );
}

export default App;
