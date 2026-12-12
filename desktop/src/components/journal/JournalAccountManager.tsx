
import React, { useState } from 'react';
import { useFinancialStore } from '@asset-simulator/shared';
import { JournalAccount } from '@asset-simulator/shared';
import { useScrollToTop } from '../../hooks/useScrollToTop';

export const JournalAccountManager: React.FC = () => {
  const scrollToTop = useScrollToTop('journal-account-manager');
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const addJournalAccount = useFinancialStore((s) => s.addJournalAccount);
  const updateJournalAccount = useFinancialStore((s) => s.updateJournalAccount);
  const fetchJournalAccounts = useFinancialStore((s) => s.fetchJournalAccounts);
  
  const [isEditing, setIsEditing] = useState(false);
  const [currentAccount, setCurrentAccount] = useState<Omit<JournalAccount, 'id'> | JournalAccount>({
    name: '',
    category: 'Expense',
    balance: 0,
    includeInSummary: true,
    showInEntry: true,
    user_id: ''
  });

  const isSystemAccount = (id: string) => id.startsWith('acc_') || id.startsWith('card_');

  const resetForm = () => {
    setIsEditing(false);
    setCurrentAccount({ name: '', category: 'Expense', balance: 0, includeInSummary: true, showInEntry: true, user_id: '' });
  };

  const handleEditClick = (account: JournalAccount) => {
    setIsEditing(true);
    setCurrentAccount(account);
    scrollToTop();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await updateJournalAccount(currentAccount as JournalAccount);
      } else {
        await addJournalAccount(currentAccount as Omit<JournalAccount, 'id'>);
      }
      // 勘定科目が変わったのでキャッシュをリフレッシュ
      await fetchJournalAccounts();
      resetForm();
    } catch (error) {
      console.error('Journal account save failed:', error);
      alert('勘定科目の保存に失敗しました');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCurrentAccount(prev => ({ ...prev, [name]: value }));
  };

  const handleShowInEntryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    setCurrentAccount(prev => ({ ...prev, showInEntry: checked }));
  };

  const handleIncludeInSummaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    setCurrentAccount(prev => ({ ...prev, includeInSummary: checked }));
  };

  return (
    <div id="journal-account-manager" className="card">
      <div className="card-header">勘定科目マスタ管理</div>
      <div className="card-body card-body-scrollable">
        <h5>{isEditing ? '勘定科目を編集' : '新しい勘定科目を追加'}</h5>
        <form onSubmit={handleSubmit} className="mb-4">
          <div className="mb-3">
            <label htmlFor="journalAccountName" className="form-label">勘定科目名</label>
            <input 
              type="text" 
              id="journalAccountName" 
              name="name"
              className="form-control" 
              value={currentAccount.name} 
              onChange={handleInputChange} 
              placeholder="例: 現金、売上、消耗品費"
              required 
            />
          </div>
          <div className="mb-3">
            <label htmlFor="journalAccountCategory" className="form-label">カテゴリ</label>
            <select 
              id="journalAccountCategory" 
              name="category"
              className="form-select" 
              value={currentAccount.category} 
              onChange={handleInputChange}
              disabled={isEditing && isSystemAccount((currentAccount as JournalAccount).id)}
            >
              <option value="Asset">資産</option>
              <option value="Liability">負債</option>
              <option value="Equity">純資産</option>
              <option value="Revenue">収益</option>
              <option value="Expense">費用</option>
            </select>
          </div>
          <div className="mb-3 form-check">
            <input
              type="checkbox"
              id="journalAccountShowInEntry"
              name="showInEntry"
              className="form-check-input"
              checked={currentAccount.showInEntry !== false}
              onChange={handleShowInEntryChange}
            />
            <label htmlFor="journalAccountShowInEntry" className="form-check-label">
              取引入力の選択肢に表示する
            </label>
            <div className="form-text">あまり使わない科目をオフにすると、仕訳・定期取引の入力時の選択肢から外れます（集計には影響しません）。</div>
          </div>
          <div className="mb-3 form-check">
            <input
              type="checkbox"
              id="journalAccountIncludeInSummary"
              name="includeInSummary"
              className="form-check-input"
              checked={currentAccount.includeInSummary}
              onChange={handleIncludeInSummaryChange}
            />
            <label htmlFor="journalAccountIncludeInSummary" className="form-check-label">
              サマリー（貸借対照表）に含める
            </label>
            <div className="form-text">株など価値が変動する資産をサマリー集計から除外したい場合はオフにします。</div>
          </div>
          <button type="submit" className="btn btn-primary">{isEditing ? '更新' : '追加'}</button>
          {isEditing && <button type="button" className="btn btn-secondary ms-2" onClick={resetForm}>キャンセル</button>}
        </form>

        <h5>登録済み勘定科目</h5>
        <table className="table">
          <thead>
            <tr>
              <th>勘定科目名</th>
              <th>カテゴリ</th>
              <th>入力時</th>
              <th>サマリー</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {journalAccounts.map(acc => (
              <tr key={acc.id}>
                <td>{acc.name}</td>
                <td>{acc.category}</td>
                <td>{acc.showInEntry === false ? '非表示' : '表示'}</td>
                <td>{acc.includeInSummary === false ? '含めない' : '含める'}</td>
                <td>
                  <button className="btn btn-sm btn-outline-primary" onClick={() => handleEditClick(acc)}>編集</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
