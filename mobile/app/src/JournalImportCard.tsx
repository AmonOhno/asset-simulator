import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  useFinancialStore,
  prepareJournalImport,
  describeJournalImportError,
  evaluateJournalImportRows,
  setImportRowAccount,
  toImportEntries,
  selectableEntryAccounts,
  JOURNAL_IMPORT_HEADERS,
  JOURNAL_IMPORT_MAX_ROWS,
  downloadJournalImportTemplate,
} from "@asset-simulator/shared";
import type { ImportSide, JournalImportEvaluation, JournalImportRow, PreparedJournalImport } from "@asset-simulator/shared";
import { CommonButton } from "@mobile-components/CommonButton";
import { SelectInput } from "@mobile-components/SelectInput";
import { useFeedback } from "@mobile-components/Feedback";

interface JournalImportCardProps {
  /** 登録が完了したとき（一覧・集計の再取得とダイアログを閉じる処理は呼び出し元で行う） */
  onImported: () => void;
  /** 登録の送信中かどうか。結果を見逃したり二重に登録したりしないよう、呼び出し元は送信中に閉じないこと */
  onSavingChange: (saving: boolean) => void;
}

// Android では CSV の MIME タイプが端末・アプリによって異なるため、よく使われるものを並べる
const ACCEPT = ".csv,text/csv,text/comma-separated-values,application/csv,application/vnd.ms-excel";

const noteStyle = { fontSize: 12, color: "var(--mui-palette-text-secondary)" } as const;
const errorStyle = { fontSize: 13, color: "var(--mui-palette-error-main)" } as const;

export function JournalImportCard({ onImported, onSavingChange }: JournalImportCardProps) {
  const journalAccounts = useFinancialStore((s) => s.journalAccounts);
  const fetchJournalAccounts = useFinancialStore((s) => s.fetchJournalAccounts);
  const importJournalEntries = useFinancialStore((s) => s.importJournalEntries);

  const { notify } = useFeedback();
  const inputRef = useRef<HTMLInputElement>(null);
  const [prepared, setPrepared] = useState<PreparedJournalImport | null>(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState<"loading" | "saving" | null>(null);
  const [error, setError] = useState("");

  const evaluations = useMemo(
    () => (prepared ? evaluateJournalImportRows(prepared.rows, journalAccounts, prepared.existing) : []),
    [prepared, journalAccounts]
  );
  const includedCount = evaluations.filter((e) => e.included).length;
  const issueCount = evaluations.filter((e) => e.issues.length > 0).length;
  const duplicateCount = evaluations.filter((e) => e.duplicate).length;

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setBusy("loading");
    setError("");
    setPrepared(null);
    setFileName(file.name);
    try {
      const accounts = await fetchJournalAccounts();
      setPrepared(await prepareJournalImport(file, accounts));
    } catch (err) {
      console.error("Failed to prepare journal import:", err);
      setError(`ファイルを読み込めませんでした。${describeJournalImportError(err)}`);
    }
    setBusy(null);
    // 同じファイルを修正して選び直したときも change イベントが発生するようにする
    input.value = "";
  };

  const updateRow = (id: string, update: (row: JournalImportRow) => JournalImportRow) =>
    setPrepared((prev) => prev && { ...prev, rows: prev.rows.map((r) => (r.id === id ? update(r) : r)) });

  const handleImport = async () => {
    setBusy("saving");
    onSavingChange(true);
    setError("");
    try {
      const count = await importJournalEntries(toImportEntries(evaluations));
      // 変更したリソースのみリフレッシュ（勘定科目の残高更新）
      await fetchJournalAccounts();
      notify(`${count}件の取引を登録しました`);
      onImported();
    } catch (err) {
      setError(`登録に失敗しました。${describeJournalImportError(err)}`);
    }
    onSavingChange(false);
    setBusy(null);
  };

  const renderAccountSelect = (row: JournalImportRow, side: ImportSide) => {
    const value = side === "debit" ? row.debitAccountId : row.creditAccountId;
    const note = side === "debit" ? row.debitNote : row.creditNote;
    return (
      <div style={{ minWidth: 0 }}>
        <SelectInput
          label={side === "debit" ? "借方" : "貸方"}
          options={[
            { label: "選択してください", value: "" },
            ...selectableEntryAccounts(journalAccounts, [value]).map((acc) => ({ label: acc.name, value: acc.id })),
          ]}
          value={value}
          onChange={(accountId) => updateRow(row.id, (r) => setImportRowAccount(r, side, accountId))}
          sizeVariant="Full"
        />
        {note && <div style={{ ...noteStyle, marginTop: 4 }}>{note}</div>}
      </div>
    );
  };

  const renderRow = ({ row, issues, duplicate, included }: JournalImportEvaluation) => (
    <li key={row.id} style={{ display: "grid", gap: 12, padding: "16px 0", borderTop: "1px solid var(--mui-palette-divider)" }}>
      <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 48 }}>
        <input
          type="checkbox"
          checked={included}
          disabled={issues.length > 0}
          onChange={(e) => {
            const { checked } = e.target;
            updateRow(row.id, (r) => ({ ...r, includeOverride: checked }));
          }}
          style={{ width: 20, height: 20, flexShrink: 0, accentColor: "var(--mui-palette-primary-main)" }}
        />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", overflowWrap: "anywhere" }}>{row.description || "（摘要なし）"}</span>
          <span style={noteStyle}>{row.line}行目 ・ {row.date || "日付なし"}</span>
        </span>
        <span style={{ fontWeight: 500 }}>{row.amount ? `¥${row.amount.toLocaleString()}` : "-"}</span>
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 12 }}>
        {renderAccountSelect(row, "debit")}
        {renderAccountSelect(row, "credit")}
      </div>
      {issues.map((issue) => <div key={issue} style={errorStyle}>{issue}</div>)}
      {duplicate && (
        <div style={{ fontSize: 13, fontWeight: 500 }}>⚠ 重複の可能性: 登録済み「{duplicate.description}」</div>
      )}
    </li>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 16, maxWidth: 600, margin: "0 auto" }}>
      <p style={{ margin: 0, fontSize: 14, color: "var(--mui-palette-text-secondary)" }}>
        1行目に見出し「{JOURNAL_IMPORT_HEADERS.join(",")}」を入れたCSVを選択してください（{JOURNAL_IMPORT_MAX_ROWS}行まで）。
        科目が空欄または未登録の場合は、同じ摘要の過去の仕訳から推測します。
      </p>
      <CommonButton label="テンプレートをダウンロード" colorVariant="text" sizeVariant="Full" onClick={downloadJournalImportTemplate} />
      <input ref={inputRef} type="file" accept={ACCEPT} onChange={handleFile} aria-label="CSVファイル" style={{ display: "none" }} />
      <CommonButton
        label={busy === "loading" ? "読み込み中..." : "CSVファイルを選択"}
        colorVariant="secondary"
        sizeVariant="Full"
        disabled={busy !== null}
        onClick={() => inputRef.current?.click()}
      />
      {fileName && <div style={{ ...noteStyle, overflowWrap: "anywhere" }}>{fileName}</div>}
      {error && !prepared && <div role="alert" style={errorStyle}>{error}</div>}

      {prepared && (
        <>
          <div style={{ fontSize: 14 }}>
            全{evaluations.length}件
            {duplicateCount > 0 && ` ・ 重複の可能性 ${duplicateCount}件`}
            {issueCount > 0 && <span style={errorStyle}> ・ 要修正 {issueCount}件（このままでは登録されません）</span>}
          </div>
          {/* 送信中の編集を防ぐ */}
          <fieldset disabled={busy !== null} style={{ border: "none", margin: 0, padding: 0, minWidth: 0 }}>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{evaluations.map(renderRow)}</ul>
          </fieldset>
          {/* 行数が多くてもすぐ登録でき、失敗時のメッセージも見えるよう下端に固定する */}
          <div style={{ position: "sticky", bottom: -24, display: "grid", gap: 8, padding: "12px 0", background: "var(--mui-palette-background-paper)" }}>
            {error && <div role="alert" style={errorStyle}>{error}</div>}
            <CommonButton
              label={busy === "saving" ? "登録中..." : `${includedCount}件を登録`}
              sizeVariant="Full"
              disabled={busy !== null || includedCount === 0}
              onClick={handleImport}
            />
          </div>
        </>
      )}
    </div>
  );
}
