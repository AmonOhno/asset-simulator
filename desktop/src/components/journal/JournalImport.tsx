// src/components/journal/JournalImport.tsx

import React, { useMemo, useState } from 'react';
import {
  useFinancialStore,
  prepareJournalImport,
  describeJournalImportError,
  evaluateJournalImportRows,
  setImportRowAccount,
  toImportEntries,
  selectableEntryAccounts,
  JOURNAL_IMPORT_HEADERS,
  JOURNAL_IMPORT_MAX_ROWS,
  downloadJournalImportTemplate,
} from '@asset-simulator/shared';
import type { ImportSide, JournalImportRow, PreparedJournalImport } from '@asset-simulator/shared';

interface JournalImportProps {
  /** 登録の送信中かどうか。結果を見逃したり二重に登録したりしないよう、呼び出し元は送信中に画面を切り替えないこと */
  onSavingChange: (saving: boolean) => void;
}

export const JournalImport: React.FC<JournalImportProps> = ({ onSavingChange }) => {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const fetchJournalAccounts = useFinancialStore((s) => s.fetchJournalAccounts);
  const importJournalEntries = useFinancialStore((s) => s.importJournalEntries);

  const [prepared, setPrepared] = useState<PreparedJournalImport | null>(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState<'loading' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const evaluations = useMemo(
    () => (prepared ? evaluateJournalImportRows(prepared.rows, journalAccounts, prepared.existing) : []),
    [prepared, journalAccounts]
  );
  const includedCount = evaluations.filter((e) => e.included).length;
  const issueCount = evaluations.filter((e) => e.issues.length > 0).length;
  const duplicateCount = evaluations.filter((e) => e.duplicate).length;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setBusy('loading');
    setError('');
    setMessage('');
    setPrepared(null);
    setFileName(file.name);
    try {
      const accounts = await fetchJournalAccounts();
      setPrepared(await prepareJournalImport(file, accounts));
    } catch (err) {
      console.error('Failed to prepare journal import:', err);
      setError(`ファイルを読み込めませんでした。${describeJournalImportError(err)}`);
    } finally {
      setBusy(null);
      // 同じファイルを修正して選び直したときも change イベントが発生するようにする
      input.value = '';
    }
  };

  const updateRow = (id: string, update: (row: JournalImportRow) => JournalImportRow) =>
    setPrepared((prev) => prev && { ...prev, rows: prev.rows.map((r) => (r.id === id ? update(r) : r)) });

  const handleImport = async () => {
    setBusy('saving');
    onSavingChange(true);
    setError('');
    try {
      const count = await importJournalEntries(toImportEntries(evaluations));
      setMessage(`${count}件の取引を登録しました。`);
      setPrepared(null);
      // 変更したリソースのみリフレッシュ（勘定科目の残高更新）
      await fetchJournalAccounts();
    } catch (err) {
      setError(`登録に失敗しました。${describeJournalImportError(err)}`);
    } finally {
      onSavingChange(false);
      setBusy(null);
    }
  };

  const renderAccountSelect = (row: JournalImportRow, side: ImportSide) => {
    const value = side === 'debit' ? row.debitAccountId : row.creditAccountId;
    const note = side === 'debit' ? row.debitNote : row.creditNote;
    return (
      <>
        <select
          className={`form-select form-select-sm ${value ? '' : 'is-invalid'}`}
          aria-label={`${row.line}行目の${side === 'debit' ? '借方科目' : '貸方科目'}`}
          value={value}
          disabled={busy !== null}
          onChange={(e) => updateRow(row.id, (r) => setImportRowAccount(r, side, e.target.value))}
        >
          <option value="">選択してください</option>
          {selectableEntryAccounts(journalAccounts, [value]).map((acc) => (
            <option key={acc.id} value={acc.id}>{acc.name}</option>
          ))}
        </select>
        {note && <div className="small text-muted">{note}</div>}
      </>
    );
  };

  return (
    <div className="card">
      <div className="card-header">CSV一括取り込み</div>
      <div className="card-body">
        <p className="mb-2">
          1行目に見出し「{JOURNAL_IMPORT_HEADERS.join(',')}」を入れたCSVを選択してください（{JOURNAL_IMPORT_MAX_ROWS}行まで）。
          科目が空欄または未登録の場合は、同じ摘要の過去の仕訳から推測します。
        </p>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <button type="button" className="btn btn-outline-primary" onClick={downloadJournalImportTemplate}>
            テンプレートをダウンロード
          </button>
          <label className={`btn btn-primary mb-0 ${busy ? 'disabled' : ''}`}>
            CSVファイルを選択
            <input type="file" accept=".csv,text/csv" className="visually-hidden" disabled={busy !== null} onChange={handleFile} />
          </label>
          {fileName && <span className="text-muted">{fileName}</span>}
          {busy === 'loading' && <span role="status">読み込み中...</span>}
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {message && <div className="alert alert-success" role="status">{message}</div>}

        {prepared && (
          <>
            <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
              <span>全{evaluations.length}件</span>
              {duplicateCount > 0 && <span className="badge bg-warning text-dark">重複の可能性 {duplicateCount}件</span>}
              {issueCount > 0 && <span className="badge bg-danger">要修正 {issueCount}件（このままでは登録されません）</span>}
              <button
                type="button"
                className="btn btn-primary ms-auto"
                disabled={busy !== null || includedCount === 0}
                onClick={handleImport}
              >
                {busy === 'saving' ? '登録中...' : `${includedCount}件を登録`}
              </button>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-top">
                <thead>
                  <tr>
                    <th>登録</th>
                    <th>行</th>
                    <th>日付</th>
                    <th>摘要</th>
                    <th>借方科目</th>
                    <th>貸方科目</th>
                    <th className="text-end">金額</th>
                    <th>確認事項</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluations.map(({ row, issues, duplicate, included }) => (
                    <tr key={row.id} className={issues.length > 0 ? 'table-danger' : duplicate ? 'table-warning' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          className="form-check-input"
                          aria-label={`${row.line}行目を登録する`}
                          checked={included}
                          disabled={busy !== null || issues.length > 0}
                          onChange={(e) => {
                            const { checked } = e.target;
                            updateRow(row.id, (r) => ({ ...r, includeOverride: checked }));
                          }}
                        />
                      </td>
                      <td>{row.line}</td>
                      <td className="text-nowrap">{row.date || '-'}</td>
                      <td>{row.description || '-'}</td>
                      <td style={{ minWidth: 160 }}>{renderAccountSelect(row, 'debit')}</td>
                      <td style={{ minWidth: 160 }}>{renderAccountSelect(row, 'credit')}</td>
                      <td className="text-end text-nowrap">{row.amount ? `¥${row.amount.toLocaleString()}` : '-'}</td>
                      <td className="small">
                        {issues.map((issue) => <div key={issue} className="text-danger">{issue}</div>)}
                        {duplicate && <div>重複の可能性: 登録済み「{duplicate.description}」</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
