import { loadCsvFile, getField } from "@/loaders";
import type { Transformer } from "@/transformers/types";
import { TAXONOMY_FILES } from "./schema";
import type { TaxonomyContext, TaxonomyNode, SocRecord } from "./types";

/**
 * SOC Code (XX-XXXX) からグループに応じた親 SOC Code を正確に算出
 */
function getParentSocCode(code: string, group: string): string | null {
  const cleanCode = code.trim();
  const [prefix, suffix] = cleanCode.split("-");

  if (!prefix || !suffix || group === "Major") return null;

  if (group === "Minor") {
    // 11-1000 -> Major (11-0000)
    return `${prefix}-0000`;
  }
  if (group === "Broad") {
    // 11-1010 -> Minor (11-1000)
    return `${prefix}-${suffix.charAt(0)}000`;
  }
  if (group === "Detailed") {
    // 11-1011 -> Broad (11-1010)
    return `${prefix}-${suffix.substring(0, 3)}0`;
  }
  return null;
}

/**
 * CSVデータから Context (全SOC定義 + 全O*NET職種) をロード
 */
export async function loadTaxonomyContext(dataDir: string): Promise<TaxonomyContext> {
  const context: TaxonomyContext = {
    socRecords: new Map(),
    onetOccupations: new Map(),
  };

  await Promise.all([
    // 1. soc_2018_definitions.csv のロード
    loadCsvFile(`${dataDir}/${TAXONOMY_FILES.socDefinitions}`, (row) => {
      const code = getField(row, ["soc_code", "code"]);
      const title = getField(row, ["soc_title", "title"]);
      const groupRaw = getField(row, ["soc_group", "group"]);
      const definition = getField(row, ["soc_definition", "definition"]);

      if (code && groupRaw) {
        const group = groupRaw as SocRecord["group"];
        context.socRecords.set(code, {
          code,
          title: title || "",
          group,
          definition: definition || undefined,
        });
      }
    }),

    // 2. occupation_data.csv のロード (前回の汎用ローダーと同じ定義を参照)
    loadCsvFile(`${dataDir}/${TAXONOMY_FILES.occupationData}`, (row) => {
      const code = getField(row, ["onetsoc_code", "onet_soc_code", "code"]);
      const title = getField(row, ["title"]);

      if (code) {
        context.onetOccupations.set(code, {
          code,
          title: title || "",
        });
      }
    }),
  ]);

  return context;
}

/**
 * 全データを結合して1つのルートツリー（Majorノードの配列）を構築
 */
export function buildTaxonomyTree(context: TaxonomyContext): TaxonomyNode[] {
  const nodesMap = new Map<string, TaxonomyNode>();
  const majorRoots: TaxonomyNode[] = [];

  // A. まず全 SOC レコードを TaxonomyNode インスタンスとして生成
  for (const [code, soc] of context.socRecords.entries()) {
    nodesMap.set(code, {
      code: soc.code,
      title: soc.title,
      group: soc.group,
      ...(soc.definition ? { definition: soc.definition } : {}),
      // Detailed 以外は children 配列を保持
      ...(soc.group !== "Detailed" ? { children: [] } : {}),
    });
  }

  // B. 親子接続 (Major -> Minor -> Broad -> Detailed)
  for (const [code, node] of nodesMap.entries()) {
    if (node.group === "Major") {
      majorRoots.push(node);
      continue;
    }

    const parentCode = getParentSocCode(code, node.group);
    if (parentCode) {
      const parentNode = nodesMap.get(parentCode);
      if (parentNode && parentNode.children) {
        parentNode.children.push(node);
      }
    }
  }

  // C. Detailed ノードの配下に O*NET-SOC (.00, .03 等) を統合
  for (const [onetCode, onetOcc] of context.onetOccupations.entries()) {
    // 11-1011.00 -> Detailed SOC は 11-1011
    const detailedCode = onetCode.split(".")[0];
    const detailedNode = nodesMap.get(detailedCode);

    if (detailedNode) {
      if (!detailedNode.children) {
        detailedNode.children = [];
      }
      detailedNode.children.push({
        code: onetOcc.code,
        title: onetOcc.title,
        group: "ONETSOC",
      });
    }
  }

  return majorRoots;
}

/**
 * 汎用 Transformer インターフェース実装
 */
export const taxonomyTransformer: Transformer<TaxonomyContext, TaxonomyNode[]> = {
  name: "masters",
  loadContext: loadTaxonomyContext,
  getKeys: () => ["soc_taxonomy_tree"],
  transform: (key, context) => {
    if (key === "soc_taxonomy_tree") {
      return buildTaxonomyTree(context);
    }
    return null;
  },
};