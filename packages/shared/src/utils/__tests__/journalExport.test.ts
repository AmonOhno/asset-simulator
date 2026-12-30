import { parseCsv } from '../csv';
import { buildAccountsCsv, buildEntriesCsv } from '../journalExport';
import { parseJournalImportCsv } from '../journalImport';

describe('buildAccountsCsv', () => {
  it('区分順に並べ、区分と表示設定を日本語で出力する', () => {
    const csv = buildAccountsCsv([
      { name: '食費', category: 'Expense', showInEntry: true },
      { name: '普通預金', category: 'Asset', showInEntry: false },
      { name: '給与', category: 'Revenue', showInEntry: true },
      { name: '現金', category: 'Asset', showInEntry: true },
    ]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(parseCsv(csv).map((r) => r.cells)).toEqual([
      ['科目名', '区分', '取引入力時の表示'],
      ['普通預金', '資産', '非表示'],
      ['現金', '資産', '表示'],
      ['給与', '収益', '表示'],
      ['食費', '費用', '表示'],
    ]);
  });
});

describe('buildEntriesCsv', () => {
  it('カンマ・引用符・改行を含んでいても、出力した CSV を一括取り込みで読み戻せる', () => {
    const entries = [
      { date: '2026-07-01', description: '本, "上巻"\n追記', debitAccountName: '書籍,雑誌', creditAccountName: '現金', amount: 1234 },
      { date: '2026-07-02', description: '返金', debitAccountName: '食費', creditAccountName: 'カード', amount: -12.5 },
    ];
    expect(parseJournalImportCsv(buildEntriesCsv(entries))).toEqual([
      { line: 2, date: '2026-07-01', description: '本, "上巻"\n追記', debitName: '書籍,雑誌', creditName: '現金', amount: 1234, errors: [] },
      { line: 4, date: '2026-07-02', description: '返金', debitName: '食費', creditName: 'カード', amount: -12.5, errors: [] },
    ]);
  });
});
