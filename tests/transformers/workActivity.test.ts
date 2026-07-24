import { describe, test, expect } from "bun:test";
import { buildWorkActivitiesTree } from "@/transformers/workActivity";
import type { WorkActivityContext } from "@/transformers/workActivity/types";

describe("Work Activity Transformer", () => {
  test("GWA -> IWA -> DWA -> Tasks 階層構造と各種要件属性が正しく結合されること", () => {
    const context: WorkActivityContext = {
      hierarchyMap: new Map([
        [
          "4.A.1.a",
          [
            {
              iwa_id: "4.A.1.a.1",
              iwa_title: "Getting Information",
              dwa_id: "4.A.1.a.1.d1",
              dwa_title: "Analyze data",
            },
          ],
        ],
      ]),
      gwaTitles: new Map([["4.A.1.a", "Getting Information"]]),
      tasksMap: new Map([
        [
          "1001",
          {
            task_id: "1001",
            onetsoc_code: "11-1011.00",
            statement: "Review data",
            task_category_id: "CAT_1",
          },
        ],
      ]),
      taskCategoriesMap: new Map([["CAT_1", "Core Task"]]),
      dwaToTasksMap: new Map([["4.A.1.a.1.d1", ["1001"]]]),
      gwaAbilitiesMap: new Map([
        ["4.A.1.a", [{ element_id: "1.A.1.a.1", element_name: "Oral Comprehension" }]],
      ]),
      gwaEssentialSkillsMap: new Map(),
      gwaTransferableSkillsMap: new Map(),
      gwaWorkStylesMap: new Map(),
    };

    const tree = buildWorkActivitiesTree(context);

    expect(tree.length).toBe(1);
    const gwa = tree[0];
    expect(gwa.gwa_id).toBe("4.A.1.a");
    expect(gwa.gwa_title).toBe("Getting Information");
    expect(gwa.required_abilities?.length).toBe(1);
    expect(gwa.required_abilities?.[0].element_id).toBe("1.A.1.a.1");

    const iwa = gwa.iwas[0];
    expect(iwa.iwa_id).toBe("4.A.1.a.1");

    const dwa = iwa.dwas[0];
    expect(dwa.dwa_id).toBe("4.A.1.a.1.d1");
    expect(dwa.related_tasks?.length).toBe(1);

    const task = dwa.related_tasks?.[0];
    expect(task?.task_id).toBe("1001");
    expect(task?.onetsoc_code).toBe("11-1011.00");
    expect(task?.statement).toBe("Review data");
    expect(task?.task_category_name).toBe("Core Task");
  });
});