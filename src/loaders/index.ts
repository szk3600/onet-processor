import { parseCsvStream } from "@/parsers/csvStream";

export function getField(row: Record<string, string>, possibleKeys: string[]): string {
  const normalizedRowKeys = new Map<string, string>();
  for (const key of Object.keys(row)) {
    const cleanKey = key
      .replace(/^\uFEFF/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    normalizedRowKeys.set(cleanKey, row[key]);
  }

  for (const pKey of possibleKeys) {
    const cleanPKey = pKey.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalizedRowKeys.has(cleanPKey)) {
      return (normalizedRowKeys.get(cleanPKey) || "").trim();
    }
  }
  return "";
}

export async function loadCsvFile<T extends Record<string, string> = Record<string, string>>(
  filePath: string | ReadableStream<Uint8Array>,
  onRow: (row: T) => void
): Promise<void> {
  await parseCsvStream<T>(filePath, onRow);
}

/**
 * 汎用ピボット集約読み込み (importance / level 等)
 */
export async function loadPivotFile(
  filePath: string,
  targetMap: Map<string, Array<{ element_id: string; importance?: number; level?: number; value?: number }>>
): Promise<void> {
  const intermediateMap = new Map<string, Map<string, { importance?: number; level?: number; value?: number }>>();

  await parseCsvStream<Record<string, string>>(filePath, (row) => {
    const code = getField(row, ["onetsoc_code", "onet_soc_code", "code"]);
    const elementId = getField(row, ["element_id", "element_code"]);
    const scaleId = getField(row, ["scale_id"]).toUpperCase();
    const valStr = getField(row, ["data_value", "value"]);
    const val = parseFloat(valStr);

    if (!code || !elementId || isNaN(val)) return;

    let occElements = intermediateMap.get(code);
    if (!occElements) {
      occElements = new Map();
      intermediateMap.set(code, occElements);
    }

    const attr = occElements.get(elementId) || {};
    if (scaleId === "IM") {
      attr.importance = val;
    } else if (scaleId === "LV") {
      attr.level = val;
    } else {
      attr.value = val;
    }
    occElements.set(elementId, attr);
  });

  for (const [code, occElements] of intermediateMap.entries()) {
    const list = [];
    for (const [element_id, attr] of occElements.entries()) {
      list.push({
        element_id,
        ...(attr.importance !== undefined ? { importance: attr.importance } : {}),
        ...(attr.level !== undefined ? { level: attr.level } : {}),
        ...(attr.value !== undefined && attr.importance === undefined ? { value: attr.value } : {}),
      });
    }
    targetMap.set(code, list);
  }
}

/**
 * 汎用カテゴリ＆パーセンテージ集約読み込み (education, training 等)
 */
export async function loadCategoryPercentFile(
  filePath: string,
  targetMap: Map<string, Array<{ category_id: number; percent: number }>>
): Promise<void> {
  await parseCsvStream<Record<string, string>>(filePath, (row) => {
    const code = getField(row, ["onetsoc_code", "onet_soc_code", "code"]);
    const categoryIdStr = getField(row, ["category"]);
    const valStr = getField(row, ["data_value", "value"]);

    const category_id = parseInt(categoryIdStr, 10);
    const percent = parseFloat(valStr);

    if (code && !isNaN(category_id) && !isNaN(percent)) {
      const list = targetMap.get(code) || [];
      list.push({ category_id, percent });
      targetMap.set(code, list);
    }
  });
}