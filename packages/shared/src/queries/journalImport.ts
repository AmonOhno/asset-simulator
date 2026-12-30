// CSV 一括取り込みの準備（ファイル読み込み + 推測・重複判定に使う既存仕訳の取得）。state は持たない。
// 他のクエリと違い、失敗時は空配列を返さず例外を投げる。取得失敗を「重複なし」と扱うと二重登録につながるため。
import { toCamelCase } from '../utils/caseConvert';
import { decodeCsv } from '../utils/csv';
import type { FrequentEntrySource } from '../utils/frequentEntries';
import { buildJournalImportRows, JournalImportFileError, parseJournalImportCsv } from '../utils/journalImport';
import type { JournalImportRow } from '../utils/journalImport';
import { describeSupabaseError } from '../utils/supabaseError';
import { JournalAccount } from '../types/common';
import { useAuthStore, supabase } from '../stores/authStore';

const SOURCE_COLUMNS = 'date, description, debit_account_id, credit_account_id, amount';
/** 科目の推測に使う直近仕訳の件数 */
const HISTORY_COUNT = 1000;
/** PostgREST の max_rows（1000）で黙って切り捨てられないよう、それ未満で分割取得する */
const PAGE_SIZE = 500;
const MAX_FILE_BYTES = 1024 * 1024;

async function fetchSources(
  userId: string,
  options: { startDate?: string; endDate?: string; limit?: number }
): Promise<FrequentEntrySource[]> {
  const { startDate, endDate, limit = Infinity } = options;
  const result: FrequentEntrySource[] = [];
  while (result.length < limit) {
    let query = supabase.from('journal_entries').select(SOURCE_COLUMNS).eq('user_id', userId);
    if (startDate) query = query.gte('date', startDate);
    if (endDate) query = query.lte('date', endDate);
    const { data, error } = await query
      .order('date', { ascending: false })
      .order('id', { ascending: true })
      .range(result.length, result.length + PAGE_SIZE - 1);
    if (error) throw error;
    result.push(...(toCamelCase(data || []) as FrequentEntrySource[]));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return result;
}

export interface PreparedJournalImport {
  rows: JournalImportRow[];
  /** 取り込む期間の登録済み仕訳（重複判定用） */
  existing: FrequentEntrySource[];
}

/** CSV ファイルを読み込み、科目を推測した確認用の行を作る */
export async function prepareJournalImport(file: File, accounts: JournalAccount[]): Promise<PreparedJournalImport> {
  const { userId } = useAuthStore.getState();
  if (!userId) throw new Error('ログインしていません。再ログインしてください。');
  if (file.size > MAX_FILE_BYTES) throw new JournalImportFileError('ファイルが大きすぎます（1MB まで）');

  const records = parseJournalImportCsv(decodeCsv(await file.arrayBuffer()));
  const dates = records.map((r) => r.date).filter(Boolean).sort();
  const [history, existing] = await Promise.all([
    fetchSources(userId, { limit: HISTORY_COUNT }),
    dates.length > 0
      ? fetchSources(userId, { startDate: dates[0], endDate: dates[dates.length - 1] })
      : Promise.resolve([]),
  ]);
  return { rows: buildJournalImportRows(records, accounts, history), existing };
}

/** 取り込み処理のエラーを利用者向けの文言にする */
export const describeJournalImportError = (error: unknown): string =>
  error instanceof JournalImportFileError ? error.message : describeSupabaseError(error);
