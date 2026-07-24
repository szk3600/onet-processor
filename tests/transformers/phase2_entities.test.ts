import { describe, test, expect } from "bun:test";
import { buildWorkActivitiesTree } from "../../src/transformer/activity";
import { buildInterestDetail } from "../../src/transformer/interest";
import { buildContentModelDict } from "../../src/transformer/reference";

describe("Phase 2 Remaining Transformers Test Suite", () => {
  test("TS-ACT-001: GWA-IWA-DWA 階層と Task マッピングを正常に結合する", () => {
    const actRows = [
      {
        gwa_element_id: "4.A.1",
        gwa_title: "Information Input",
        iwa_element_id: "4.A.1.a",
        iwa_title: "Getting Information",
        dwa_id: "4.A.1.a.1.i1",
        dwa_title: "Analyze operational data",
      },
    ];

    const taskDwaMap = new Map([
      [
        "4.A.1.a.1.i1",
        [
          { task_id: "20461", onetsoc_code: "11-1011.00", statement: "Analyze business metrics" },
        ],
      ],
    ]);

    const tree = buildWorkActivitiesTree(actRows, taskDwaMap);

    expect(tree).toHaveLength(1);
    expect(tree[0].dwa_id).toBe("4.A.1.a.1.i1");
    expect(tree[0].related_tasks).toHaveLength(1);
    expect(tree[0].related_tasks![0].task_id).toBe("20461");
  });

  test("TS-INT-001: RIASEC タイプ詳細を正しいメタデータで結合する", () => {
    const context = {
      descriptionMap: new Map([["1.A", "Realistic occupations frequently involve work activities..."]]),
      keywordsMap: new Map([["1.A", ["Practical", "Hands-on"]]]),
    };

    const detail = buildInterestDetail("1.A", "Realistic", context);

    expect(detail.interest_type_id).toBe("1.A");
    expect(detail.name).toBe("Realistic");
    expect(detail.keywords).toEqual(["Practical", "Hands-on"]);
  });

  test("TS-REF-001: Content Model 辞書を正しく構築し、N/A説明文を除外する", () => {
    const rows = [
      { element_id: "1.A.1", element_name: "Cognitive Abilities", description: "Abilities that influence..." },
      { element_id: "1.A.2", element_name: "Physical Abilities", description: "N/A" },
    ];

    const dict = buildContentModelDict(rows);

    expect(dict["1.A.1"].element_name).toBe("Cognitive Abilities");
    expect(dict["1.A.1"].description).toBe("Abilities that influence...");
    expect(dict["1.A.2"].description).toBeUndefined();
  });
});