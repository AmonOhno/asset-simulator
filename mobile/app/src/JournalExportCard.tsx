import { useState } from "react";
import { describeSupabaseError, exportJournalAccounts, exportJournalEntries, todayLocalString } from "@asset-simulator/shared";
import { CommonButton } from "@mobile-components/CommonButton";
import { DateInput } from "@mobile-components/DateInput";
import { useFeedback } from "@mobile-components/Feedback";

const headingStyle = { margin: 0, fontSize: "1rem", fontWeight: 500 } as const;
const textStyle = { margin: 0, fontSize: 14, color: "var(--mui-palette-text-secondary)" } as const;
const errorStyle = { fontSize: 13, color: "var(--mui-palette-error-main)" } as const;

export function JournalExportCard() {
  const { notify } = useFeedback();
  const [startDate, setStartDate] = useState(() => `${todayLocalString().slice(0, 8)}01`);
  const [endDate, setEndDate] = useState(() => todayLocalString());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const invalidPeriod = !startDate || !endDate || startDate > endDate;

  const run = async (label: string, exporter: () => Promise<number>) => {
    setBusy(true);
    setError("");
    try {
      const count = await exporter();
      notify(count > 0 ? `${label}を${count}件出力しました` : `出力する${label}がありません`);
    } catch (err) {
      console.error("Failed to export CSV:", err);
      setError(`${label}の出力に失敗しました。${describeSupabaseError(err)}`);
    }
    setBusy(false);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 32, maxWidth: 600, margin: "0 auto" }}>
      {error && <div role="alert" style={errorStyle}>{error}</div>}
      <section style={{ display: "grid", gap: 16 }}>
        <h3 style={headingStyle}>取引データ</h3>
        <p style={textStyle}>指定した期間の取引を日付順に出力します。出力したファイルは「CSV一括取り込み」で取り込めます。</p>
        <DateInput label="開始日" value={startDate} onChange={setStartDate} sizeVariant="Full" />
        <DateInput label="終了日" value={endDate} onChange={setEndDate} sizeVariant="Full" />
        {invalidPeriod && <div style={errorStyle}>開始日と終了日を、開始日が終了日以前になるように指定してください。</div>}
        <CommonButton
          label="取引データを出力"
          sizeVariant="Full"
          disabled={busy || invalidPeriod}
          onClick={() => run("取引データ", () => exportJournalEntries(startDate, endDate))}
        />
      </section>
      <section style={{ display: "grid", gap: 16 }}>
        <h3 style={headingStyle}>勘定科目リスト</h3>
        <p style={textStyle}>登録済みのすべての勘定科目を、科目名・区分・取引入力時の表示の列で出力します。</p>
        <CommonButton label="勘定科目リストを出力" sizeVariant="Full" disabled={busy} onClick={() => run("勘定科目", exportJournalAccounts)} />
      </section>
    </div>
  );
}
