// src/components/JournalEntryForm.tsx

import React, { useEffect, useState } from 'react';
import { useFinancialStore, fetchFrequentEntrySets, todayLocalString, selectableEntryAccounts } from '@asset-simulator/shared';
import type { FrequentEntrySet } from '@asset-simulator/shared';

export const JournalEntryForm: React.FC = () => {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const addJournalEntry = useFinancialStore((s) => s.addJournalEntry);

  const [visible, setVisible] = useState(true);

  const [date, setDate] = useState(todayLocalString());
  const [description, setDescription] = useState('');
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [suggestions, setSuggestions] = useState<FrequentEntrySet[]>([]);
  // 登録件数。変化するたびにサジェストを再取得し、交通費の行きを入力した直後に帰りの候補を表示する
  const [registeredCount, setRegisteredCount] = useState(0);

  // 直近の仕訳から「よく使う取引入力値セット」を取得してサジェストする
  useEffect(() => {
    let isMounted = true;
    fetchFrequentEntrySets().then((sets) => {
      if (isMounted) setSuggestions(sets);
    });
    return () => {
      isMounted = false;
    };
  }, [registeredCount]);

  // 「入力時に非表示」の科目は選択肢から外す（選択済みの科目は残す）
  const entryAccounts = selectableEntryAccounts(journalAccounts, [debitAccountId, creditAccountId]);

  const accountName = (id: string) =>
    journalAccounts.find((acc) => acc.id === id)?.name ?? '不明';

  const applySuggestion = (suggestion: FrequentEntrySet) => {
    setDescription(suggestion.description);
    setDebitAccountId(suggestion.debitAccountId);
    setCreditAccountId(suggestion.creditAccountId);
    setAmount(String(suggestion.amount));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !description || !debitAccountId || !creditAccountId || !amount) {
      alert('すべての項目を入力してください。');
      return;
    }

    await addJournalEntry({
      date,
      description,
      debitAccountId,
      creditAccountId,
      amount: parseFloat(amount),
      user_id: ''
    });
    setRegisteredCount((c) => c + 1);

    // フォームをリセット
    setDescription('');
    setDebitAccountId('');
    setCreditAccountId('');
    setAmount('');
  };

  return (
    <div className="card">
      <div
        className="card-header"
        role="button"
        tabIndex={0}
        onClick={() => setVisible(v => !v)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setVisible(v => !v); } }}
        style={{ cursor: 'pointer' }}
        aria-expanded={visible}
      >
        仕訳入力
      </div>
      {visible && (
        <div className="card-body">
          {suggestions.length > 0 && (
            <div className="mb-3">
              <div className="form-label">よく使う入力</div>
              <div className="d-flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={`${s.isReturnTrip ? 'return' : 'frequent'}-${s.description}-${s.debitAccountId}-${s.creditAccountId}-${s.amount}`}
                    type="button"
                    className={`btn btn-sm ${s.isReturnTrip ? 'btn-primary' : 'btn-outline-primary'}`}
                    onClick={() => applySuggestion(s)}
                  >
                    {s.isReturnTrip && <span className="badge bg-light text-primary me-1">帰り</span>}
                    {s.description} ¥{s.amount.toLocaleString()}（{accountName(s.debitAccountId)} / {accountName(s.creditAccountId)}）
                  </button>
                ))}
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="date" className="form-label">日付</label>
            <input
              type="date"
              className="form-control"
              id="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="description" className="form-label">摘要</label>
            <input
              type="text"
              className="form-control"
              id="description"
              placeholder='例: 7月分給与'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <div className="row mb-3">
            <div className="col">
              <label htmlFor="debitAccount" className="form-label">借方勘定科目</label>
              <select
                className="form-select"
                id="debitAccount"
                value={debitAccountId}
                onChange={(e) => setDebitAccountId(e.target.value)}
                required
              >
                <option value="">選択してください</option>
                {entryAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="col">
              <label htmlFor="creditAccount" className="form-label">貸方勘定科目</label>
              <select
                className="form-select"
                id="creditAccount"
                value={creditAccountId}
                onChange={(e) => setCreditAccountId(e.target.value)}
                required
              >
                <option value="">選択してください</option>
                {entryAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.category})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mb-3">
            <label htmlFor="amount" className="form-label">金額</label>
            <div className="input-group">
              <span className="input-group-text">¥</span>
              <input
                type="number"
                className="form-control"
                id="amount"
                placeholder='10000'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">登録</button>
        </form>
      </div>
      )}
    </div>
  );
};