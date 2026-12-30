// src/components/journal/JournalExport.tsx

import React, { useState } from 'react';
import { describeSupabaseError, exportJournalAccounts, exportJournalEntries, todayLocalString } from '@asset-simulator/shared';

export const JournalExport: React.FC = () => {
  const [startDate, setStartDate] = useState(() => `${todayLocalString().slice(0, 8)}01`);
  const [endDate, setEndDate] = useState(() => todayLocalString());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'warning' | 'danger'; text: string } | null>(null);

  const invalidPeriod = !startDate || !endDate || startDate > endDate;

  const run = async (label: string, exporter: () => Promise<number>) => {
    setBusy(true);
    setResult(null);
    try {
      const count = await exporter();
      setResult(
        count > 0
          ? { type: 'success', text: `${label}を${count}件出力しました。` }
          : { type: 'warning', text: `出力する${label}がありません。` }
      );
    } catch (err) {
      console.error('Failed to export CSV:', err);
      setResult({ type: 'danger', text: `${label}の出力に失敗しました。${describeSupabaseError(err)}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">CSV出力</div>
      <div className="card-body">
        {result && <div className={`alert alert-${result.type}`} role="status">{result.text}</div>}

        <h2 className="h6">取引データ</h2>
        <p className="text-muted small">指定した期間の取引を日付順に出力します。出力したファイルは「CSV一括取り込み」で取り込めます。</p>
        <div className="d-flex flex-wrap align-items-end gap-2 mb-1">
          <div>
            <label htmlFor="export-start" className="form-label">開始日</label>
            <input id="export-start" type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label htmlFor="export-end" className="form-label">終了日</label>
            <input id="export-end" type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || invalidPeriod}
            onClick={() => run('取引データ', () => exportJournalEntries(startDate, endDate))}
          >
            取引データを出力
          </button>
        </div>
        {invalidPeriod && <div className="text-danger small">開始日と終了日を、開始日が終了日以前になるように指定してください。</div>}

        <hr />
        <h2 className="h6">勘定科目リスト</h2>
        <p className="text-muted small">登録済みのすべての勘定科目を、科目名・区分・取引入力時の表示の列で出力します。</p>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run('勘定科目', exportJournalAccounts)}>
          勘定科目リストを出力
        </button>
      </div>
    </div>
  );
};
