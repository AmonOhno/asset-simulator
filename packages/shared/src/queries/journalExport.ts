// CSV 出力（取得してファイルとして保存する）。state は持たない。
// 失敗時に空や途中までのファイルを正常な出力と誤解させないよう、空配列を返さず例外を投げる。
import { toCamelCase } from '../utils/caseConvert';
import { downloadCsv } from '../utils/csv';
import { todayLocalString } from '../utils/dateUtils';
import { buildAccountsCsv, buildEntriesCsv } from '../utils/journalExport';
import type { ExportEntry } from '../utils/journalExport';
import { useAuthStore, supabase } from '../stores/authStore';
import { fetchAllPages } from './paging';

const requireUserId = (): string => {
  const { userId } = useAuthStore.getState();
  if (!userId) throw new Error('ログインしていません。再ログインしてください。');
  return userId;
};

/** 勘定科目リストを CSV で保存し、出力件数を返す。0 件ならファイルは作らない */
export async function exportJournalAccounts(): Promise<number> {
  const userId = requireUserId();
  const rows = await fetchAllPages((from, to) =>
    supabase
      .from('journal_accounts')
      .select('name, category, show_in_entry')
      .eq('user_id', userId)
      .order('name', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)
  );
  if (rows.length > 0) downloadCsv(`journal_accounts_${todayLocalString()}.csv`, buildAccountsCsv(toCamelCase(rows)));
  return rows.length;
}

/** 期間内（両端を含む）の取引データを日付順の CSV で保存し、出力件数を返す。0 件ならファイルは作らない */
export async function exportJournalEntries(startDate: string, endDate: string): Promise<number> {
  const userId = requireUserId();
  const rows = await fetchAllPages((from, to) =>
    supabase
      .from('v_journal_entries_for_calendar')
      .select('date, description, debit_account_name, credit_account_name, amount')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)
  );
  if (rows.length > 0) {
    downloadCsv(`journal_entries_${startDate}_${endDate}.csv`, buildEntriesCsv(toCamelCase(rows) as ExportEntry[]));
  }
  return rows.length;
}
