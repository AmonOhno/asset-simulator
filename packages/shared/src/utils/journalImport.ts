// src/utils/journalImport.ts
// 取引データ（専用テンプレート CSV）の一括取り込みロジック。desktop / mobile の取り込み画面で共通利用する。

import { JournalAccount, JournalEntry } from '../types/common';
import type { FrequentEntrySource } from './frequentEntries';
import { downloadCsv, parseCsv, stringifyCsv } from './csv';

export const JOURNAL_IMPORT_HEADERS = ['日付', '摘要', '借方科目', '貸方科目', '金額'] as const;
/** 1 回に取り込める最大行数 */
export const JOURNAL_IMPORT_MAX_ROWS = 500;
/** テンプレート CSV（見出し行のみ） */
export const JOURNAL_IMPORT_TEMPLATE = stringifyCsv([[...JOURNAL_IMPORT_HEADERS]]);

export const downloadJournalImportTemplate = () =>
  downloadCsv('journal_import_template.csv', JOURNAL_IMPORT_TEMPLATE);

/** ファイルの内容が原因のエラー。message をそのまま利用者に表示できる */
export class JournalImportFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JournalImportFileError';
  }
}

export type ImportSide = 'debit' | 'credit';

/** CSV 1 行を解釈した結果（勘定科目は名称のまま） */
export interface JournalImportRecord {
  line: number;
  date: string; // YYYY-MM-DD。解釈できなければ空文字
  description: string;
  debitName: string;
  creditName: string;
  amount: number; // 解釈できなければ 0
  /** ファイル側の修正が必要な問題 */
  errors: string[];
}

/** 確認画面で編集する 1 行 */
export interface JournalImportRow extends JournalImportRecord {
  /** 仕訳 ID。通信断後の再送で二重登録にならないよう、送信時ではなく読み込み時に発行する */
  id: string;
  debitAccountId: string; // 未確定なら空文字
  creditAccountId: string;
  /** 科目を推測した・確定できなかった理由（ファイルの科目名どおり、または手動選択なら null） */
  debitNote: string | null;
  creditNote: string | null;
  /** 利用者がチェックを操作した場合の値。未操作なら重複の有無で決まる */
  includeOverride?: boolean;
}

export interface JournalImportEvaluation {
  row: JournalImportRow;
  /** 登録を妨げる問題。空なら登録できる */
  issues: string[];
  /** 重複の可能性がある登録済みの仕訳 */
  duplicate: FrequentEntrySource | null;
  /** 登録対象か */
  included: boolean;
}

const normalizeText = (s: string) => s.normalize('NFKC').replace(/\s+/g, ' ').trim();

/** YYYY-MM-DD / YYYY/M/D / YYYY年M月D日 / YYYYMMDD を YYYY-MM-DD にする。実在しない日付は null */
export function parseImportDate(value: string): string | null {
  const text = normalizeText(value);
  const m =
    /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(text)?.filter((_, i) => i !== 2) ??
    /^(\d{4})年(\d{1,2})月(\d{1,2})日$/.exec(text) ??
    /^(\d{4})(\d{2})(\d{2})$/.exec(text);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${m[1]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** 1234 / 1,234 / ¥1,234 / 1,234円 / -1,234（全角可）を数値にする。解釈できなければ null */
export function parseImportAmount(value: string): number | null {
  const text = normalizeText(value).replace(/[−‐]/g, '-').replace(/\s/g, '');
  const m = /^(-?)[¥\\]?(-?)(\d+|\d{1,3}(?:,\d{3})+)(\.\d+)?円?$/.exec(text);
  if (!m || (m[1] && m[2])) return null;
  const amount = Number(m[3].replace(/,/g, '') + (m[4] ?? ''));
  return m[1] || m[2] ? -amount : amount;
}

/**
 * 引用符なしの「1,234」が「1」と「234」の 2 列に分かれた形か。
 * 余分な見出しがあると列数では検知できないため、金額の直後のセルの形で判定する。
 */
const looksSplitByThousands = (amountText: string, nextText: string): boolean =>
  /^-?[¥\\]?-?\d{1,3}$/.test(normalizeText(amountText)) && /^\d{3}(\.\d+)?円?$/.test(normalizeText(nextText));

/** テンプレート形式の CSV を行ごとに解釈する。ファイル全体が読めない場合は JournalImportFileError を投げる */
export function parseJournalImportCsv(text: string): JournalImportRecord[] {
  let records;
  try {
    records = parseCsv(text);
  } catch (error) {
    throw new JournalImportFileError((error as Error).message);
  }
  const [header, ...body] = records;
  if (!header) throw new JournalImportFileError('ファイルが空です');

  const names = header.cells.map(normalizeText);
  const missing = JOURNAL_IMPORT_HEADERS.filter((h) => !names.includes(h));
  if (missing.length > 0) {
    throw new JournalImportFileError(
      `見出し行に「${missing.join('」「')}」の列がありません。テンプレートの見出しをそのまま使ってください。`
    );
  }
  if (body.length === 0) throw new JournalImportFileError('取引データの行がありません');
  if (body.length > JOURNAL_IMPORT_MAX_ROWS) {
    throw new JournalImportFileError(
      `一度に取り込めるのは${JOURNAL_IMPORT_MAX_ROWS}行までです（${body.length}行ありました）。ファイルを分割してください。`
    );
  }

  const columns = JOURNAL_IMPORT_HEADERS.map((h) => names.indexOf(h));
  const amountIndex = names.indexOf('金額');
  return body.map(({ line, cells }) => {
    const [dateText, description, debitName, creditName, amountText] = columns.map((i) => (cells[i] ?? '').trim());
    const date = parseImportDate(dateText);
    const amount = parseImportAmount(amountText);
    const errors: string[] = [];
    // カンマを含む値を引用符で囲まずに書くと列がずれ、誤った内容で登録されてしまうため弾く
    if (looksSplitByThousands(amountText, cells[amountIndex + 1] ?? '')) {
      errors.push('金額が桁区切りのカンマで分かれている可能性があります（1234 または "1,234" と書いてください）');
    } else if (cells.slice(names.length).some((c) => c.trim() !== '')) {
      errors.push('列の数が見出しより多くなっています（カンマを含む値は " で囲んでください）');
    }
    if (!date) errors.push(dateText ? `日付「${dateText}」を読み取れません` : '日付がありません');
    if (!description) errors.push('摘要がありません');
    if (!amount) errors.push(amountText ? `金額「${amountText}」は使えません（0 以外の数値）` : '金額がありません');
    return { line, date: date ?? '', description, debitName, creditName, amount: amount ?? 0, errors };
  });
}

/** entries の中で最も多く使われた値を返す。同数なら先に現れたもの */
function mostFrequent<T>(entries: T[], keyOf: (entry: T) => string): T | undefined {
  const counts = new Map<string, { entry: T; count: number }>();
  for (const entry of entries) {
    const found = counts.get(keyOf(entry));
    if (found) found.count += 1;
    else counts.set(keyOf(entry), { entry, count: 1 });
  }
  let best: { entry: T; count: number } | undefined;
  counts.forEach((c) => {
    if (!best || c.count > best.count) best = c;
  });
  return best?.entry;
}

/**
 * CSV の科目名を勘定科目に対応付け、空欄・未登録の科目は同じ摘要の過去の仕訳から推測する。
 * 片方の科目が確定していれば、その科目を同じ側で使った仕訳を優先する。最多（同数なら新しい方）を採用する。
 */
export function buildJournalImportRows(
  records: JournalImportRecord[],
  accounts: JournalAccount[],
  history: FrequentEntrySource[],
  createId: () => string = () => `je_${crypto.randomUUID()}`
): JournalImportRow[] {
  const idsByName = new Map<string, string[]>();
  for (const account of accounts) {
    const name = normalizeText(account.name);
    idsByName.set(name, [...(idsByName.get(name) ?? []), account.id]);
  }

  const knownIds = new Set(accounts.map((a) => a.id));
  const historyByDescription = new Map<string, FrequentEntrySource[]>();
  [...history]
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach((entry) => {
      if (!knownIds.has(entry.debitAccountId) || !knownIds.has(entry.creditAccountId)) return;
      const key = normalizeText(entry.description).toLowerCase();
      const list = historyByDescription.get(key);
      if (list) list.push(entry);
      else historyByDescription.set(key, [entry]);
    });

  const noteFor = (name: string, matches: string[], guessed: boolean): string => {
    if (!name) return guessed ? '過去の仕訳から推測' : '科目を選択してください';
    const reason = matches.length > 1 ? `「${name}」は同名の科目が複数あります` : `「${name}」は未登録です`;
    return guessed ? `${reason}（過去の仕訳から推測）` : reason;
  };

  return records.map((record) => {
    const matchesOf = (name: string) => (name ? idsByName.get(normalizeText(name)) ?? [] : []);
    const debitMatches = matchesOf(record.debitName);
    const creditMatches = matchesOf(record.creditName);
    const debitFixed = debitMatches.length === 1 ? debitMatches[0] : '';
    const creditFixed = creditMatches.length === 1 ? creditMatches[0] : '';
    let debitAccountId = debitFixed;
    let creditAccountId = creditFixed;

    if (!debitFixed || !creditFixed) {
      const past = historyByDescription.get(normalizeText(record.description).toLowerCase()) ?? [];
      if (!debitFixed && !creditFixed) {
        const pair = mostFrequent(past, (e) => `${e.debitAccountId}\u0000${e.creditAccountId}`);
        debitAccountId = pair?.debitAccountId ?? '';
        creditAccountId = pair?.creditAccountId ?? '';
      } else if (debitFixed) {
        const usable = past.filter((e) => e.creditAccountId !== debitFixed);
        const sameSide = usable.filter((e) => e.debitAccountId === debitFixed);
        creditAccountId = mostFrequent(sameSide.length ? sameSide : usable, (e) => e.creditAccountId)?.creditAccountId ?? '';
      } else {
        const usable = past.filter((e) => e.debitAccountId !== creditFixed);
        const sameSide = usable.filter((e) => e.creditAccountId === creditFixed);
        debitAccountId = mostFrequent(sameSide.length ? sameSide : usable, (e) => e.debitAccountId)?.debitAccountId ?? '';
      }
    }

    return {
      ...record,
      id: createId(),
      debitAccountId,
      creditAccountId,
      debitNote: debitFixed ? null : noteFor(record.debitName, debitMatches, !!debitAccountId),
      creditNote: creditFixed ? null : noteFor(record.creditName, creditMatches, !!creditAccountId),
    };
  });
}

/** 確認画面で科目を選び直す。選び直しで重複になった行が登録対象に残らないよう「登録する」の指定は解除する */
export function setImportRowAccount(row: JournalImportRow, side: ImportSide, accountId: string): JournalImportRow {
  const includeOverride = row.includeOverride === false ? false : undefined;
  return side === 'debit'
    ? { ...row, debitAccountId: accountId, debitNote: null, includeOverride }
    : { ...row, creditAccountId: accountId, creditNote: null, includeOverride };
}

/**
 * 各行の問題・重複・登録対象かどうかを判定する。
 * 重複の可能性: 登録済みの仕訳と日付・金額が同じで、口座（資産・負債）の科目が同じ側で一致するもの。
 * 口座を含まない仕訳は借方・貸方の両方が一致した場合のみ。同一ファイル内の同じ内容の行は別取引とみなす。
 */
export function evaluateJournalImportRows(
  rows: JournalImportRow[],
  accounts: JournalAccount[],
  existing: FrequentEntrySource[]
): JournalImportEvaluation[] {
  const holdingIds = new Set(
    accounts.filter((a) => a.category === 'Asset' || a.category === 'Liability').map((a) => a.id)
  );
  const keyOf = (date: string, amount: number) => `${date}|${Number(amount)}`;
  const existingByKey = new Map<string, FrequentEntrySource[]>();
  for (const entry of existing) {
    const key = keyOf(entry.date, entry.amount);
    const list = existingByKey.get(key);
    if (list) list.push(entry);
    else existingByKey.set(key, [entry]);
  }

  return rows.map((row) => {
    const issues = [...row.errors];
    if (!row.debitAccountId) issues.push('借方科目が未選択です');
    if (!row.creditAccountId) issues.push('貸方科目が未選択です');
    if (row.debitAccountId && row.debitAccountId === row.creditAccountId) issues.push('借方と貸方が同じ科目です');

    const duplicate =
      (existingByKey.get(keyOf(row.date, row.amount)) ?? []).find((e) => {
        const sameDebit = !!row.debitAccountId && e.debitAccountId === row.debitAccountId;
        const sameCredit = !!row.creditAccountId && e.creditAccountId === row.creditAccountId;
        return (
          (sameDebit && sameCredit) ||
          (sameDebit && holdingIds.has(row.debitAccountId)) ||
          (sameCredit && holdingIds.has(row.creditAccountId))
        );
      }) ?? null;

    return {
      row,
      issues,
      duplicate,
      included: issues.length === 0 && (row.includeOverride ?? duplicate === null),
    };
  });
}

/** 登録対象の行を仕訳に変換する */
export function toImportEntries(evaluations: JournalImportEvaluation[]): Array<Omit<JournalEntry, 'user_id'>> {
  return evaluations
    .filter((e) => e.included)
    .map(({ row }) => ({
      id: row.id,
      date: row.date,
      description: row.description,
      debitAccountId: row.debitAccountId,
      creditAccountId: row.creditAccountId,
      amount: row.amount,
    }));
}
