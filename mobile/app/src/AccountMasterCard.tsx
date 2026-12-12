import { useState } from "react";
import { useFinancialStore } from "@asset-simulator/shared";
import type { AccountCategory } from "@asset-simulator/shared";
import { TextInput } from "@mobile-components/TextInput";
import { SelectInput } from "@mobile-components/SelectInput";
import { CommonButton } from "@mobile-components/CommonButton";
import { Dialog } from "@mobile-components/Dialog";
import { List, ListItem, ListSubheader, ListEmpty } from "@mobile-components/List";
import { OverflowMenu } from "@mobile-components/OverflowMenu";
import { IconButton } from "@mobile-components/IconButton";
import { Switch } from "@mobile-components/Switch";
import { Fab } from "@mobile-components/Fab";
import { useFeedback } from "@mobile-components/Feedback";
import { materialIconPaths } from "@mobile-components/icons";

const accountTypes: { label: string; value: AccountCategory }[] = [
  { label: "資産", value: "Asset" },
  { label: "負債", value: "Liability" },
  { label: "純資産", value: "Equity" },
  { label: "収益", value: "Revenue" },
  { label: "費用", value: "Expense" },
];

export function AccountMasterCard() {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const addJournalAccount = useFinancialStore((s) => s.addJournalAccount);
  const updateJournalAccount = useFinancialStore((s) => s.updateJournalAccount);
  const deleteJournalAccount = useFinancialStore((s) => s.deleteJournalAccount);

  const { notify, confirm } = useFeedback();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<AccountCategory>("Asset");
  const [showInEntry, setShowInEntry] = useState(true);
  const [busy, setBusy] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  type Account = (typeof journalAccounts)[number];

  const addAccount = async () => {
    if (!name) {
      notify("勘定科目名を入力してください");
      return;
    }
    setBusy(true);
    try {
      await addJournalAccount({ name, category, balance: 0, showInEntry, user_id: "" });
      notify(`勘定科目「${name}」を追加しました`);
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Failed to add journal account:", error);
      notify("勘定科目の追加に失敗しました。通信を確認してください。");
    } finally {
      setBusy(false);
    }
  };

  // 目のアイコン: 取引入力の選択肢に表示するかを切り替える。更新中の行は二重操作を防ぐ
  const toggleShowInEntry = async (acc: Account) => {
    if (togglingId === acc.id) return;
    const next = acc.showInEntry === false;
    setTogglingId(acc.id);
    try {
      await updateJournalAccount({ ...acc, showInEntry: next });
      notify(next ? `「${acc.name}」を入力時に表示します` : `「${acc.name}」を入力時に表示しません`);
    } catch (error) {
      console.error("Failed to update journal account:", error);
      notify("勘定科目の更新に失敗しました。通信を確認してください。");
    } finally {
      setTogglingId(null);
    }
  };

  const openDialog = () => {
    setName("");
    setCategory("Asset");
    setShowInEntry(true);
    setIsDialogOpen(true);
  };

  const removeAccount = async (acc: Account) => {
    const ok = await confirm({
      title: `勘定科目「${acc.name}」を削除しますか？`,
      confirmLabel: "削除",
      destructive: true,
    });
    if (!ok) return;
    await deleteJournalAccount(acc);
  };

  return (
    <>
      <List>
        {journalAccounts.length === 0 && <ListEmpty>登録された勘定科目はありません。右下の「勘定科目を追加」から登録できます。</ListEmpty>}
        {accountTypes.map((type) => {
          const items = journalAccounts.filter((acc) => acc.category === type.value);
          if (items.length === 0) return null;
          return [
            <ListSubheader key={`${type.value}-h`}>{type.label}</ListSubheader>,
            ...items.map((acc) => {
              const shown = acc.showInEntry !== false;
              return (
                <ListItem
                  key={acc.id}
                  // 入力時に非表示の科目は名前を薄く表示する
                  primary={<span style={shown ? undefined : { color: "var(--mui-palette-text-disabled)" }}>{acc.name}</span>}
                  trailing={
                    <>
                      <IconButton
                        icon={shown ? materialIconPaths.visibility : materialIconPaths.visibilityOff}
                        label={shown ? `${acc.name}：入力時に表示中（タップで非表示）` : `${acc.name}：入力時に非表示（タップで表示）`}
                        color={shown ? "var(--mui-palette-primary-main)" : "var(--mui-palette-text-secondary)"}
                        onClick={() => toggleShowInEntry(acc)}
                      />
                      <OverflowMenu
                        label={`${acc.name} の操作`}
                        items={[{ label: "削除", onClick: () => removeAccount(acc), destructive: true }]}
                      />
                    </>
                  }
                />
              );
            }),
          ];
        })}
      </List>
      <Fab label="勘定科目を追加" onClick={openDialog} />

      <Dialog isOpen={isDialogOpen} onClose={() => setIsDialogOpen(false)} title="勘定科目の追加">
        <div style={{ display: "grid", gap: 20 }}>
          <TextInput label="科目名" placeholder="例: 普通預金" value={name} onChange={setName} sizeVariant="Full" />
          <SelectInput
            label="区分"
            options={accountTypes}
            value={category}
            onChange={(v) => setCategory(v as AccountCategory)}
            sizeVariant="Full"
          />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div style={{ fontSize: "1rem" }}>取引入力の選択肢に表示する</div>
              <div style={{ fontSize: "0.875rem", color: "var(--mui-palette-text-secondary)" }}>
                オフにすると、取引・定期取引の入力時に選択肢に出なくなります
              </div>
            </div>
            <Switch checked={showInEntry} onChange={setShowInEntry} label="取引入力の選択肢に表示する" />
          </div>
          <CommonButton label={busy ? "追加中..." : "追加"} sizeVariant="Full" disabled={busy} onClick={addAccount} />
        </div>
      </Dialog>
    </>
  );
}
