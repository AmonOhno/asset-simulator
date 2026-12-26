-- 勘定科目の「サマリーに含める」設定（include_in_summary）は廃止し、
-- 同じ列を「取引入力の選択肢に表示するか」として使っている。意味に合わせて列名を変更する。
--
-- 破壊的変更: 列名が変わるため、適用後は include_in_summary を参照する旧コードの書き込みが失敗する。
-- アプリのデプロイと合わせて適用すること。値（既定値 true・NOT NULL）はそのまま引き継ぐ。

ALTER TABLE "public"."journal_accounts"
    RENAME COLUMN "include_in_summary" TO "show_in_entry";

COMMENT ON COLUMN "public"."journal_accounts"."show_in_entry" IS 'false の場合、取引入力（仕訳・定期取引）の勘定科目の選択肢に表示しない。編集中の取引で既に選択されている科目は表示する。集計・既存仕訳には影響しない。既定値は true。';
