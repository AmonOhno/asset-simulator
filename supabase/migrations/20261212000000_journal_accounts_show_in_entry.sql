-- 勘定科目ごとに、取引入力（仕訳・定期取引）の選択肢に表示するかを切り替えられるようにする
--
-- 既存の科目はすべて表示（true）のまま。false の科目も既存の仕訳・集計には影響しない。

ALTER TABLE "public"."journal_accounts"
    ADD COLUMN IF NOT EXISTS "show_in_entry" boolean DEFAULT true NOT NULL;

COMMENT ON COLUMN "public"."journal_accounts"."show_in_entry" IS 'false の場合、取引入力（仕訳・定期取引）の勘定科目の選択肢に表示しない。編集中の取引で既に選択されている科目は表示する。集計・既存仕訳には影響しない。既定値は true。';
