-- 複数の仕訳を 1 トランザクションで登録し、勘定科目の残高もあわせて更新する関数（CSV 一括取り込み用）
-- 1 件でも不正な行があれば全件ロールバックされる。戻り値は登録件数。
-- p_entries: [{ id, date, description, debit_account_id, credit_account_id, amount }, ...]

CREATE OR REPLACE FUNCTION "public"."import_journal_entries"("p_user_id" "uuid", "p_entries" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY INVOKER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_count integer;
BEGIN
  IF p_entries IS NULL OR jsonb_typeof(p_entries) <> 'array' OR jsonb_array_length(p_entries) = 0 THEN
    RAISE EXCEPTION '取り込む仕訳が指定されていません';
  END IF;

  -- journal_entries の勘定科目は NULL を許容するため、欠落した行をここで弾く
  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_entries) AS e(debit_account_id text, credit_account_id text)
    WHERE e.debit_account_id IS NULL OR e.credit_account_id IS NULL
  ) THEN
    RAISE EXCEPTION '勘定科目が指定されていない仕訳があります';
  END IF;

  INSERT INTO public.journal_entries (id, date, description, debit_account_id, credit_account_id, amount, user_id)
  SELECT e.id, e.date, e.description, e.debit_account_id, e.credit_account_id, e.amount, p_user_id
  FROM jsonb_to_recordset(p_entries) AS e(
    id text, date date, description text, debit_account_id text, credit_account_id text, amount numeric
  );
  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- 残高の更新（create_journal_entry と同じく 借方は加算・貸方は減算）
  UPDATE public.journal_accounts a
  SET balance = COALESCE(a.balance, 0) + d.delta
  FROM (
    SELECT t.account_id, SUM(t.delta) AS delta
    FROM (
      SELECT e.debit_account_id AS account_id, e.amount AS delta
      FROM jsonb_to_recordset(p_entries) AS e(debit_account_id text, amount numeric)
      UNION ALL
      SELECT e.credit_account_id, -e.amount
      FROM jsonb_to_recordset(p_entries) AS e(credit_account_id text, amount numeric)
    ) t
    GROUP BY t.account_id
  ) d
  WHERE a.id = d.account_id
    AND a.user_id = p_user_id;

  RETURN v_count;
END;
$$;

ALTER FUNCTION "public"."import_journal_entries"("p_user_id" "uuid", "p_entries" "jsonb") OWNER TO "postgres";

GRANT ALL ON FUNCTION "public"."import_journal_entries"("p_user_id" "uuid", "p_entries" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."import_journal_entries"("p_user_id" "uuid", "p_entries" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."import_journal_entries"("p_user_id" "uuid", "p_entries" "jsonb") TO "service_role";
