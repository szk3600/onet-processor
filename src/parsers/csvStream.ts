/**
 * CSVの1行をパースしてフィールドの配列を返す
 */
export function parseCsvLine(line: string, delimiter = ","): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"' && inQuotes && nextChar === '"') {
      current += '"';
      i++; // 2つ目のクォートをスキップ
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim().replace(/^"|"$/g, ""));
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim().replace(/^"|"$/g, ""));
  return result;
}

/**
 * ストリームまたはファイルパスから CSV を1行ずつパースしてコールバックを実行する
 */
export async function parseCsvStream<T extends Record<string, string> = Record<string, string>>(
  source: string | ReadableStream<Uint8Array>,
  onRow: (row: T) => void,
  options?: { delimiter?: string }
): Promise<void> {
  const delimiter = options?.delimiter ?? ",";
  const stream = typeof source === "string" ? Bun.file(source).stream() : source;
  const reader = stream.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let headers: string[] | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.trim()) continue;

      // UTF-8 BOM の除去
      const cleanLine = line.replace(/^\uFEFF/, "");
      const fields = parseCsvLine(cleanLine, delimiter);

      if (!headers) {
        headers = fields.map((h) => h.trim());
      } else {
        const row: Record<string, string> = {};
        headers.forEach((header, idx) => {
          row[header] = fields[idx] ?? "";
        });
        onRow(row as T);
      }
    }
  }

  // 残りのバッファを処理
  if (buffer.trim()) {
    const cleanLine = buffer.replace(/^\uFEFF/, "");
    const fields = parseCsvLine(cleanLine, delimiter);
    if (headers) {
      const row: Record<string, string> = {};
      headers.forEach((header, idx) => {
        row[header] = fields[idx] ?? "";
      });
      onRow(row as T);
    }
  }
}