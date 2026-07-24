import { describe, test, expect } from "bun:test";
import { getField, loadPivotFile } from "@/loaders";

describe("Loader Module (Generic I/O)", () => {
  describe("getField (表記揺れ吸収)", () => {
    test("大文字小文字や記号、BOMが混ざったキーから正しく値を取得できること", () => {
      const row = {
        "\uFEFFO*NET-SOC Code": "11-1011.00",
        "Element ID": "1.A.1.a",
        "Data Value": "4.50",
      };

      expect(getField(row, ["onetsoc_code", "code"])).toBe("11-1011.00");
      expect(getField(row, ["element_id"])).toBe("1.A.1.a");
      expect(getField(row, ["data_value", "value"])).toBe("4.50");
    });
  });

  describe("loadPivotFile (汎用ピボット読み込み)", () => {
    test("ピボット形式のストリームから有効なレコードのみを抽出してコールバックへ渡すこと", async () => {
      const csvContent = `O*NET-SOC Code,Element ID,Scale ID,Data Value
11-1011.00,1.A.1.a,IM,4.5
11-1011.00,1.A.1.a,LV,6.0
11-1011.00,1.A.1.a,IM,N/A`;

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(csvContent));
          controller.close();
        },
      });

      const records: PivotRecord[] = [];
      await loadPivotFile(stream as any, (record) => {
        records.push(record);
      });

      // N/A は排除され、数値の2件のみ取得されること
      expect(records).toHaveLength(2);
      expect(records[0]).toEqual({
        code: "11-1011.00",
        elementId: "1.A.1.a",
        scaleId: "IM",
        value: 4.5,
      });
      expect(records[1]).toEqual({
        code: "11-1011.00",
        elementId: "1.A.1.a",
        scaleId: "LV",
        value: 6.0,
      });
    });
  });
});