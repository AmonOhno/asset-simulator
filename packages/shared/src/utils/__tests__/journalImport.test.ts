/** @jest-environment node */
// decodeCsv が使う TextDecoder は jsdom 環境に無いため node 環境で実行する
import { decodeCsv, parseCsv } from '../csv';
import {
  buildJournalImportRows,
  evaluateJournalImportRows,
  JOURNAL_IMPORT_MAX_ROWS,
  JOURNAL_IMPORT_TEMPLATE,
  JournalImportFileError,
  parseImportAmount,
  parseImportDate,
  parseJournalImportCsv,
  setImportRowAccount,
  toImportEntries,
} from '../journalImport';
import type { JournalAccount } from '../../types/common';

const account = (id: string, name: string, category: JournalAccount['category']): JournalAccount => ({
  id, name, category, balance: 0, showInEntry: true, user_id: 'u',
});
const accounts = [
  account('cash', '現金', 'Asset'),
  account('card', 'カード', 'Liability'),
  account('food', '食費', 'Expense'),
  account('daily', '日用品', 'Expense'),
];
const entry = (date: string, description: string, debitAccountId: string, creditAccountId: string, amount = 100) => ({
  date, description, debitAccountId, creditAccountId, amount,
});
const HEADER = '日付,摘要,借方科目,貸方科目,金額';
const build = (body: string, history: ReturnType<typeof entry>[] = [], accs = accounts) => {
  let n = 0;
  return buildJournalImportRows(parseJournalImportCsv(`${HEADER}\n${body}`), accs, history, () => `je_${++n}`);
};

describe('parseCsv / decodeCsv', () => {
  it('引用符内のカンマ・改行・エスケープと CRLF を扱い、行番号は実ファイルの行を指す', () => {
    expect(parseCsv('a,"b,""1""\r\nc"\r\n\r\n,,\r\nd,e')).toEqual([
      { line: 1, cells: ['a', 'b,"1"\nc'] },
      { line: 5, cells: ['d', 'e'] },
    ]);
  });

  it('閉じられていない引用符はエラーにする', () => {
    expect(() => parseCsv('a\n"b,c')).toThrow('2行目');
  });

  it('UTF-8（BOM 付き）と Shift_JIS を判別する', () => {
    expect(decodeCsv(new Uint8Array([0xef, 0xbb, 0xbf, 0xe6, 0x97, 0xa5]))).toBe('日');
    expect(decodeCsv(new Uint8Array([0x93, 0xfa, 0x95, 0x74]))).toBe('日付');
  });
});

describe('parseImportDate / parseImportAmount', () => {
  it.each([
    ['2026-07-03', '2026-07-03'],
    ['2026/7/3', '2026-07-03'],
    ['2026年7月3日', '2026-07-03'],
    ['20260703', '2026-07-03'],
    ['２０２６/７/３', '2026-07-03'],
    ['2024/2/29', '2024-02-29'],
    ['2026/2/29', null],
    ['2026/13/1', null],
    ['26/7/3', null],
    ['', null],
  ])('日付 %s → %s', (input, expected) => expect(parseImportDate(input)).toBe(expected));

  it.each([
    ['1234', 1234],
    ['1,234,567', 1234567],
    ['¥1,234', 1234],
    ['￥１，２３４', 1234],
    ['1,234円', 1234],
    ['-500', -500],
    ['¥-500', -500],
    ['12.5', 12.5],
    ['12,34', null],
    ['abc', null],
    ['', null],
  ])('金額 %s → %s', (input, expected) => expect(parseImportAmount(input)).toBe(expected));
});

describe('parseJournalImportCsv', () => {
  it('見出しの並び順が違っても余分な列があっても読める', () => {
    const [r] = parseJournalImportCsv('金額,日付,メモ,摘要,貸方科目,借方科目\n500,2026/7/3,x,スーパー,現金,食費');
    expect(r).toEqual({
      line: 2, date: '2026-07-03', description: 'スーパー', debitName: '食費', creditName: '現金', amount: 500, errors: [],
    });
  });

  it('見出し不足・空・データ行なし・行数超過はファイルのエラーにする', () => {
    expect(() => parseJournalImportCsv('日付,摘要\n1,2')).toThrow('「借方科目」「貸方科目」「金額」');
    expect(() => parseJournalImportCsv('')).toThrow(JournalImportFileError);
    expect(() => parseJournalImportCsv(JOURNAL_IMPORT_TEMPLATE)).toThrow('取引データの行がありません');
    const row = '\n2026/7/3,a,食費,現金,1';
    expect(parseJournalImportCsv(HEADER + row.repeat(JOURNAL_IMPORT_MAX_ROWS))).toHaveLength(JOURNAL_IMPORT_MAX_ROWS);
    expect(() => parseJournalImportCsv(HEADER + row.repeat(JOURNAL_IMPORT_MAX_ROWS + 1))).toThrow('行までです');
  });

  it('不正な行は理由を付けて残す', () => {
    const [bad, shifted] = parseJournalImportCsv(`${HEADER}\n2026/2/30,,食費,現金,0\n2026/7/3,a,食費,現金,500,余分`);
    expect(bad.errors).toHaveLength(3);
    expect(shifted.errors[0]).toContain('列の数');
  });
});

describe('引用符なしの桁区切り（1,234）による列ずれの検出', () => {
  const errorsOf = (csv: string) => parseJournalImportCsv(csv)[0].errors.join();

  it.each([
    ['備考列がある', `${HEADER},備考\n2026/1/1,昼食,食費,現金,1,234`],
    ['見出しが空の列がある', `${HEADER},\n2026/1/1,昼食,食費,現金,1,234`],
    ['行末に余分なカンマがある', `${HEADER},備考\n2026/1/1,昼食,食費,現金,1,234,`],
    ['100 万以上の金額', `${HEADER},備考,メモ\n2026/1/1,昼食,食費,現金,"¥1",234,567円`],
    ['金額の次が摘要', '日付,借方科目,貸方科目,金額,摘要,備考\n2026/1/1,食費,現金,-1,234円,昼食'],
  ])('%s: 誤った金額で登録せずエラーにする', (_, csv) => {
    expect(errorsOf(csv)).toContain('桁区切り');
  });

  it('引用符で囲んだ金額や、数字でない備考・3 桁でない数字の備考はエラーにしない', () => {
    expect(errorsOf(`${HEADER},備考\n2026/1/1,昼食,食費,現金,"1,234",567`)).toBe('');
    expect(errorsOf(`${HEADER},備考\n2026/1/1,昼食,食費,現金,500,会社`)).toBe('');
    expect(errorsOf(`${HEADER},備考\n2026/1/1,昼食,食費,現金,500,12`)).toBe('');
  });
});

describe('buildJournalImportRows', () => {
  it('科目名を勘定科目に対応付ける', () => {
    expect(build('2026/7/3,a, 食費 ,ｶｰﾄﾞ,1')[0]).toMatchObject({
      debitAccountId: 'food', creditAccountId: 'card', debitNote: null, creditNote: null,
    });
  });

  it('空欄は同じ摘要の最多の組み合わせ、同数なら新しい方から推測する', () => {
    const history = [
      entry('2026-01-01', 'スーパー', 'food', 'cash'),
      entry('2026-01-02', 'スーパー', 'food', 'cash'),
      entry('2026-03-01', 'スーパー', 'daily', 'card'),
      entry('2026-01-01', '薬局', 'food', 'cash'),
      entry('2026-02-01', '薬局', 'daily', 'cash'),
    ];
    const [a, b, c] = build('2026/7/3,スーパー,,,1\n2026/7/3,薬局,,現金,1\n2026/7/3,未知,,現金,1', history);
    expect(a).toMatchObject({ debitAccountId: 'food', creditAccountId: 'cash', debitNote: '過去の仕訳から推測' });
    expect(b).toMatchObject({ debitAccountId: 'daily', creditAccountId: 'cash', creditNote: null });
    expect(c).toMatchObject({ debitAccountId: '', debitNote: '科目を選択してください' });
  });

  it('片方が指定済みなら同じ側で一致する仕訳を優先し、貸借が同じ科目になる推測はしない', () => {
    const history = [
      entry('2026-01-01', 'x', 'food', 'cash'),
      entry('2026-01-02', 'x', 'food', 'cash'),
      entry('2026-01-03', 'x', 'daily', 'card'),
    ];
    const [a, b] = build('2026/7/3,x,,カード,1\n2026/7/3,x,現金,,1', history);
    expect(a.debitAccountId).toBe('daily');
    expect(b.creditAccountId).toBe('card');
  });

  it('未登録・同名重複の科目は理由を示す', () => {
    const accs = [...accounts, account('food2', '食費', 'Expense')];
    const [a, b] = build('2026/7/3,x,外食,現金,1\n2026/7/3,y,食費,現金,1', [entry('2026-01-01', 'x', 'food', 'cash')], accs);
    expect(a.debitNote).toBe('「外食」は未登録です（過去の仕訳から推測）');
    expect(b).toMatchObject({ debitAccountId: '', debitNote: '「食費」は同名の科目が複数あります' });
  });
});

describe('evaluateJournalImportRows', () => {
  const evaluate = (body: string, existing: ReturnType<typeof entry>[]) =>
    evaluateJournalImportRows(build(body), accounts, existing);

  it('日付・金額・口座の科目が同じなら、費用科目や摘要が違っても重複として初期状態で除外する', () => {
    const [e] = evaluate('2026/7/3,別の摘要,日用品,現金,500', [entry('2026-07-03', 'スーパー', 'food', 'cash', 500)]);
    expect(e.duplicate).not.toBeNull();
    expect(e.included).toBe(false);
  });

  it('費用科目だけの一致、日付・金額・貸借の側の違いは重複としない', () => {
    const result = evaluate('2026/7/3,a,食費,現金,500', [
      entry('2026-07-03', 'a', 'food', 'card', 500),
      entry('2026-07-04', 'a', 'food', 'cash', 500),
      entry('2026-07-03', 'a', 'food', 'cash', 501),
      entry('2026-07-03', 'a', 'cash', 'food', 500),
    ]);
    expect(result[0]).toMatchObject({ duplicate: null, included: true });
  });

  it('重複でもチェックすれば登録対象になるが、問題のある行はチェックしても対象にならない', () => {
    const existing = [entry('2026-07-03', 'a', 'food', 'cash', 500)];
    const rows = build('2026/7/3,a,食費,現金,500\n2026/7/3,a,食費,食費,1\n2026/7/3,a,,現金,1').map((r) => ({ ...r, includeOverride: true }));
    const result = evaluateJournalImportRows(rows, accounts, existing);
    expect(result.map((e) => e.included)).toEqual([true, false, false]);
    expect(toImportEntries(result)).toEqual([
      { id: 'je_1', date: '2026-07-03', description: 'a', debitAccountId: 'food', creditAccountId: 'cash', amount: 500 },
    ]);
  });

  it('科目の選び直しで重複になった行は除外に戻り、手動で外した行は外れたままになる', () => {
    const existing = [entry('2026-07-03', 'a', 'food', 'card', 500)];
    const [row] = build('2026/7/3,a,食費,現金,500');
    const changed = setImportRowAccount({ ...row, includeOverride: true }, 'credit', 'card');
    expect(evaluateJournalImportRows([changed], accounts, existing)[0].included).toBe(false);
    const off = setImportRowAccount({ ...row, includeOverride: false }, 'debit', 'daily');
    expect(evaluateJournalImportRows([off], accounts, existing)[0].included).toBe(false);
  });
});
