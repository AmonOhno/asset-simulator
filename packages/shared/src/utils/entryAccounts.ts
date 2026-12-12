import { JournalAccount } from '../types/common';

/**
 * 取引入力（仕訳・定期取引）の勘定科目の選択肢に出す科目を返す。
 * `showInEntry === false` の科目は除外するが、`keepIds`（編集中の取引で選択済みの科目など）は
 * 非表示設定でも残し、編集時に選択が消えないようにする。並び順は元の配列のまま。
 */
export const selectableEntryAccounts = (
  accounts: JournalAccount[],
  keepIds: Array<string | null | undefined> = []
): JournalAccount[] => {
  const keep = new Set(keepIds.filter((id): id is string => !!id));
  return accounts.filter((a) => a.showInEntry !== false || keep.has(a.id));
};
