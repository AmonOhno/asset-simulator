/** PostgREST の max_rows（1000）で黙って切り捨てられないよう、それ未満で分割取得する */
const PAGE_SIZE = 500;

/**
 * 全件（limit 指定時は最大でその件数）を分割取得する。失敗時は例外を投げる。
 * ページの境目で行が重複・欠落しないよう、fetchPage は並び順が一意に決まる order を指定すること。
 */
export async function fetchAllPages(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: unknown }>,
  limit = Infinity
): Promise<any[]> {
  const result: any[] = [];
  while (result.length < limit) {
    const { data, error } = await fetchPage(result.length, result.length + PAGE_SIZE - 1);
    if (error) throw error;
    result.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return result;
}
