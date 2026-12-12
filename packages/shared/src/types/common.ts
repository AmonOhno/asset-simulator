// src/types/common.ts

// --- マスタデータ定義 ---

/**
 * 金融口座のマスタデータ
 * 銀行口座、証券口座など、資産の保管場所を定義します。
 */
export interface Account {
  id: string; // 一意のID (例: acc_123)
  name: string; // 口座名 (例: 「三菱UFJ銀行」)
  institution: string; // 金融機関 (例: 「三菱UFJ銀行」)
  branchNumber: string; // 支店番号
  type: 'savings' | 'checking' | 'investment' | 'other'; // 種別
  accountNumber: string; // 口座番号
  accountHolder: string; // 口座名義人
  user_id: string; // ユーザーID
}

/**
 * クレジットカードのマスタデータ
 * 支払い手段としてのクレジットカードを定義します。
 */
export interface CreditCard {
  id: string; // 一意のID (例: card_abc)
  name: string; // カード名 (例: 「楽天カード」)
  closingDay: number; // 締め日 (1-31)
  paymentDay: number; // 支払日 (1-31)
  linkedAccountId: string; // 引落口座のID
  user_id: string; // ユーザーID
}

// --- 勘定科目関連 ---

/**
 * 勘定科目のカテゴリ
 */
export type AccountCategory = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';

/**
 * 勘定科目の定義
 * ユーザーが仕訳で選択する科目です。
 */
export interface JournalAccount {
  id: string;
  name: string;
  category: AccountCategory;
  balance: number;
  includeInSummary: boolean; // 貸借対照表サマリーに含めるか（false: 変動資産等をサマリー集計から除外）
  showInEntry: boolean; // 取引入力の選択肢に表示するか（false: 選択肢から外す。集計には影響しない）
  user_id: string; // ユーザーID
}

// --- 仕訳データ定義 ---

/**
 * 仕訳（ジャーナルエントリー）の定義
 */
export interface JournalEntry {
  id: string; // 一意のID
  date: string; // 取引日 (YYYY-MM-DD)
  description: string; // 摘要
  debitAccountId: string; // 借方勘定科目のID (JournalAccount.id)
  creditAccountId: string; // 貸方勘定科目のID (JournalAccount.id)
  amount: number; // 金額
  user_id: string; // ユーザーID
}

/**
 * カレンダー表示用 VIEW `v_journal_entries_for_calendar` の型定義
 * 勘定科目の名称とカテゴリが事前に JOIN されているため
 * MainCalendar での find() 検索が不要になり、パフォーマンス向上
 */
export interface CalendarJournalEntry {
  id: string; // 仕訳ID
  date: string; // 取引日 (YYYY-MM-DD)
  description: string; // 摘要
  amount: number; // 金額
  debitAccountId: string; // 借方勘定科目のID
  debitAccountName: string; // 借方勘定科目の名称
  debitAccountCategory: AccountCategory; // 借方勘定科目のカテゴリ
  creditAccountId: string; // 貸方勘定科目のID
  creditAccountName: string; // 貸方勘定科目の名称
  creditAccountCategory: AccountCategory; // 貸方勘定科目のカテゴリ
  userId: string; // ユーザーID
}

/**
 * DB VIEW `v_balance_sheet` の型定義
 */
export interface BalanceSheetView {
  userId: string;
  accountId: string;
  category: AccountCategory;
  name: string;
  sumAmount: number;
}

/**
 * DB VIEW `v_profit_loss_statement` の型定義
 */
export interface ProfitLossView {
  userId: string;
  accountId: string;
  category: AccountCategory;
  name: string;
  sumAmount: number;
}

// --- 定期取引リマインド ---
export type RecurrenceFrequency = 'free' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type HolidayDivOfMonth = 'before' | 'after' | 'none';

/**
 * 定期取引の定義
 * ユーザーが設定した定期的に発生する取引を管理します。
 */

export interface RecurringTransaction {
  user_id: string; // ユーザーID
  id: string; // 'reg_<uuid>' 形式
  name: string; // 取引名（例：「家賃支払い」）
  description: string; // 仕訳の摘要
  debitAccountId: string; // 借方勘定科目のID
  creditAccountId: string; // 貸方勘定科目のID
  amount: number; // 金額（0円の場合は実行時に入力）
  frequency: RecurrenceFrequency; // 頻度
  startDate?: string; // 開始日 (YYYY-MM-DD)
  endDate?: string; // 終了日 (YYYY-MM-DD) - オプション
  dateOfYear: string; // 年の何日か（年次の場合）
  dateOfMonth: number; // 月の何日か（月次の場合）
  holidayDivOfMonth: HolidayDivOfMonth; // 月の祝日区分
  monFlgOfWeek?: boolean; // 月曜日に実行するか
  tueFlgOfWeek?: boolean; // 火曜日に実行するか
  wedFlgOfWeek?: boolean; // 水曜日に実行するか
  thuFlgOfWeek?: boolean; // 木曜日に実行するか
  friFlgOfWeek?: boolean; // 金曜日に実行するか
  satFlgOfWeek?: boolean; // 土曜日に実行するか
  sunFlgOfWeek?: boolean; // 日曜日に実行するか
  publicHolidayExFlgOfWeek?: boolean; // 祝日を除外するか
  lastExecutedDate?: string; // 最終実行日 (YYYY-MM-DD)
}

// --- 支出目標 ---
export type GoalPeriod = 'day' | 'month';

/**
 * 対象勘定科目（1 件以上）の合計に対する、期間（日次/月次）ごとの支出目標
 */
export interface Goal {
  id: string; // 'goal_<uuid>' 形式
  name: string; // 目標の表示名（空文字の場合は対象勘定科目名から生成する）
  accountIds: string[]; // 対象勘定科目のIDリスト (JournalAccount.id)。この合計を実績とする
  period: GoalPeriod; // 目標期間: day（日次）/ month（月次）
  amount: number; // 目標金額（円）
  userId: string; // ユーザーID
}

// --- スケジュールイベント ---
export interface ScheduleEvent {
  eventId: string; // 一意のID
  title: string; // イベントタイトル
  allDayFlg: boolean; // 終日フラグ
  startDate: string; // 開始日 (YYYY-MM-DD)
  startTime?: string | null; // 開始時間 (HH:MM) - 終日の場合はnull
  endDate: string; // 終了日 (YYYY-MM-DD)
  endTime?: string | null; // 終了時間 (HH:MM) - 終日の場合はnull
  description?: string; // イベント説明
  createdAt: string; // 作成日時 (ISO 8601)
  userId: string; // ユーザーID
}