import { selectableEntryAccounts } from '../entryAccounts';
import type { JournalAccount } from '../../types/common';

const acc = (id: string, showInEntry?: boolean): JournalAccount =>
  ({ id, name: id, category: 'Expense', balance: 0, includeInSummary: true, showInEntry, user_id: 'u' }) as JournalAccount;

describe('selectableEntryAccounts', () => {
  const accounts = [acc('a', true), acc('b', false), acc('c', undefined), acc('d', false)];

  it('showInEntry が false の科目を除外し、未設定は表示扱いにする', () => {
    expect(selectableEntryAccounts(accounts).map((a) => a.id)).toEqual(['a', 'c']);
  });

  it('keepIds に含まれる科目は非表示設定でも残し、元の並び順を保つ', () => {
    expect(selectableEntryAccounts(accounts, ['d', '', null, undefined]).map((a) => a.id)).toEqual(['a', 'c', 'd']);
  });
});
