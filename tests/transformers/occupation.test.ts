import { describe, test, expect } from "bun:test";
import { loadCsvFile, getField } from "@/loaders";
import { buildOccupationDetail } from "@/transformers/occupation";
import type { OccupationContext } from "@/transformers/occupation/types";

describe("Occupation Transformer - sample_of_reported_titles Integration", () => {
  test("sample_of_reported_titles.csv が正しくマージされ配列として出力されること", async () => {
    const primaryCsv = `O*NET-SOC Code,Title,Description
11-1011.00,"Chief Executives","Desc A"`;

    const sampleTitlesCsv = `O*NET-SOC Code,Reported Job Title
11-1011.00,"Chief Executive Officer (CEO)"
11-1011.00,"Commissioner"
11-1011.00,"Executive Director"`;

    const context = await loadMockContext(primaryCsv, sampleTitlesCsv);

    const detail = buildOccupationDetail("11-1011.00", context);

    expect(detail).not.toBeNull();
    expect(detail).toEqual({
      code: "11-1011.00",
      title: "Chief Executives",
      description: "Desc A",
      sample_of_reported_titles: [
        "Chief Executive Officer (CEO)",
        "Commissioner",
        "Executive Director",
      ],
    });
  });

  test("sample_of_reported_titles にデータが存在しない場合はキー自体が含まれないこと", async () => {
    const primaryCsv = `O*NET-SOC Code,Title,Description\n11-1012.00,"General Managers","Desc B"`;
    const sampleTitlesCsv = `O*NET-SOC Code,Reported Job Title\n11-1011.00,"Chief Executive Officer"`;

    const context = await loadMockContext(primaryCsv, sampleTitlesCsv);
    const detail = buildOccupationDetail("11-1012.00", context);

    expect(detail).not.toBeNull();
    expect(detail?.sample_of_reported_titles).toBeUndefined();
  });
});

/** テスト用 Mock ロードヘルパー */
async function loadMockContext(
  primaryCsv: string,
  sampleTitlesCsv: string
): Promise<OccupationContext> {
  const context: OccupationContext = {
    occupationsMap: new Map(),
    sampleTitlesMap: new Map(),
  };

  const streamPrimary = createStream(primaryCsv);
  const streamSample = createStream(sampleTitlesCsv);

  await Promise.all([
    loadCsvFile(streamPrimary as any, (row) => {
      const code = getField(row, ["onetsoc_code", "code"]);
      const title = getField(row, ["title"]);
      const description = getField(row, ["description"]);
      if (code) {
        context.occupationsMap.set(code, {
          code,
          title: title || "",
          description: description || undefined,
        });
      }
    }),
    loadCsvFile(streamSample as any, (row) => {
      const code = getField(row, ["onetsoc_code", "code"]);
      const title = getField(row, ["reported_job_title", "title"]);
      if (code && title) {
        const list = context.sampleTitlesMap.get(code) || [];
        list.push(title);
        context.sampleTitlesMap.set(code, list);
      }
    }),
  ]);

  return context;
}

function createStream(content: string): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(content));
      controller.close();
    },
  });
}