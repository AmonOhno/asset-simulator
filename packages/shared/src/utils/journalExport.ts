// src/utils/journalExport.ts
// 勘定科目・取引データの CSV 出力（内容の組み立てのみ。取得は queries/journalExport.ts）

import { AccountCategory, CalendarJournalEntry, JournalAccount } from '../types/common';
import { stringifyCsv } from './csv';
import { JOURNAL_IMPORT_HEADERS } from './journalImport';

/** 区分の表示名。並びは貸借対照表・損益計算書の順で、出力する行の並び順にも使う */
const CATEGORY_LABELS: Array<[AccountCategory, string]> = [
  ['Asset', '資産'],
  ['Liability', '負債'],
  ['Equity', '純資産'],
  ['Revenue', '収益'],
  ['Expense', '費用'],
];

/** 勘定科目リストの CSV。区分順、同じ区分内は渡された順に並べる */
export function buildAccountsCsv(accounts: Array<Pick<JournalAccount, 'name' | 'category' | 'showInEntry'>>): string {
  const rows = CATEGORY_LABELS.flatMap(([category, label]) =>
    accounts
      .filter((a) => a.category === category)
      .map((a) => [a.name, label, a.showInEntry === false ? '非表示' : '表示'])
  );
  return stringifyCsv([['科目名', '区分', '取引入力時の表示'], ...rows]);
}

export type ExportEntry = Pick<
  CalendarJournalEntry,
  'date' | 'description' | 'debitAccountName' | 'creditAccountName' | 'amount'
>;

/** 取引データの CSV。一括取り込みのテンプレートと同じ列構成にし、そのまま取り込めるようにする */
export function buildEntriesCsv(entries: ExportEntry[]): string {
  return stringifyCsv([
    [...JOURNAL_IMPORT_HEADERS],
    ...entries.map((e) => [e.date, e.description, e.debitAccountName ?? '', e.creditAccountName ?? '', String(e.amount)]),
  ]);
}
