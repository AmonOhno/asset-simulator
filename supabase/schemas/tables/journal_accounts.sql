-- 勘定科目テーブル

CREATE TABLE IF NOT EXISTS "public"."journal_accounts" (
    "id" "text" NOT NULL,
    "name" "text" NOT NULL,
    "category" "text" NOT NULL,
    "balance" numeric DEFAULT 0.0,
    "user_id" "uuid" NOT NULL,
    "show_in_entry" boolean DEFAULT true NOT NULL
);

ALTER TABLE "public"."journal_accounts" OWNER TO "postgres";

COMMENT ON COLUMN "public"."journal_accounts"."show_in_entry" IS 'false の場合、取引入力（仕訳・定期取引）の勘定科目の選択肢に表示しない。編集中の取引で既に選択されている科目は表示する。集計・既存仕訳には影響しない。既定値は true。';

ALTER TABLE ONLY "public"."journal_accounts"
    ADD CONSTRAINT "journal_accounts_pkey" PRIMARY KEY ("id", "user_id");

CREATE INDEX "idx_journal_accounts_user_id" ON "public"."journal_accounts" USING "btree" ("user_id");

GRANT ALL ON TABLE "public"."journal_accounts" TO "anon";
GRANT ALL ON TABLE "public"."journal_accounts" TO "authenticated";
GRANT ALL ON TABLE "public"."journal_accounts" TO "service_role";
