/** CSV の 1 レコード。line は開始行の行番号（1 始まり。セル内改行があっても実ファイルの行を指す） */
export interface CsvRecord {
  line: number;
  cells: string[];
}

/**
 * CSV のバイト列を文字列にする。UTF-8（BOM 有無とも）として読めなければ Shift_JIS とみなす。
 * 日本語版 Excel の「CSV（コンマ区切り）」は Shift_JIS で保存されるため両方に対応する。
 */
export function decodeCsv(bytes: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('shift_jis').decode(bytes);
  }
}

/**
 * RFC 4180 準拠の CSV パーサ（引用符・セル内のカンマ/改行・"" エスケープ・CRLF/LF/CR に対応）。
 * すべてのセルが空の行は読み飛ばす。引用符が閉じられていない場合は例外を投げる。
 */
export function parseCsv(text: string): CsvRecord[] {
  const records: CsvRecord[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let recordLine = 1;

  const endRecord = () => {
    cells.push(cell);
    if (cells.some((c) => c.trim() !== '')) records.push({ line: recordLine, cells });
    cells = [];
    cell = '';
  };

  // 先頭の BOM と改行コードの違いを吸収する
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '\n') line += 1;

    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (ch === '"' && cell.trim() === '') {
      cell = '';
      quoted = true;
    } else if (ch === ',') {
      cells.push(cell);
      cell = '';
    } else if (ch === '\n') {
      endRecord();
      recordLine = line;
    } else {
      cell += ch;
    }
  }
  if (quoted) throw new Error(`${recordLine}行目: 引用符（"）が閉じられていません`);
  endRecord();
  return records;
}

/** 行の配列を CSV にする。Excel で文字化けしないよう BOM を付け、改行は CRLF にする */
export function stringifyCsv(rows: string[][]): string {
  const escape = (cell: string) => (/[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  return `\uFEFF${rows.map((cells) => `${cells.map(escape).join(',')}\r\n`).join('')}`;
}

/** 文字列を CSV ファイルとしてブラウザにダウンロードさせる */
export function downloadCsv(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // 直後に解放するとダウンロードが始まらないブラウザがあるため遅らせる
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
