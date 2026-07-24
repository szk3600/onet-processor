import { loadCsvFile, getField } from "@/loaders";
import type { Transformer } from "@/transformers/types";
import { WORK_ACTIVITY_FILES } from "./schema";
import type {
  WorkActivityContext,
  GwaNode,
  IwaNode,
  DwaNode,
  RelatedTask,
  RequiredElement,
} from "./types";

/**
 * 全属性 CSV ファイルの並列ロード
 */
export async function loadWorkActivityContext(dataDir: string): Promise<WorkActivityContext> {
  const context: WorkActivityContext = {
    hierarchyMap: new Map(),
    gwaTitles: new Map(),
    tasksMap: new Map(),
    taskCategoriesMap: new Map(),
    dwaToTasksMap: new Map(),
    gwaAbilitiesMap: new Map(),
    gwaEssentialSkillsMap: new Map(),
    gwaTransferableSkillsMap: new Map(),
    gwaWorkStylesMap: new Map(),
  };

  const loadGwaRequirement = (fileName: string, targetMap: Map<string, RequiredElement[]>) => {
    return loadCsvFile(`${dataDir}/${fileName}`, (row) => {
      const gwaId = getField(row, ["gwa_element_id", "element_id"]);
      const elementId = getField(row, ["required_element_id", "element_id"]);
      const elementName = getField(row, ["element_name", "title"]);

      if (gwaId && elementId) {
        const list = targetMap.get(gwaId) || [];
        list.push({
          element_id: elementId,
          ...(elementName ? { element_name: elementName } : {}),
        });
        targetMap.set(gwaId, list);
      }
    });
  };

  await Promise.all([
    // 1. content_model_reference.csv (GWA Element ID -> GWA Element Name)
    loadCsvFile(`${dataDir}/${WORK_ACTIVITY_FILES.contentModelReference}`, (row) => {
      const elementId = getField(row, ["element_id", "elementid"]);
      const elementName = getField(row, ["element_name", "elementname", "name"]);

      if (elementId && elementName) {
        context.gwaTitles.set(elementId, elementName);
      }
    }),

    // 2. gwas_to_iwas_to_dwas.csv (v30.3の最新ヘッダー対応)
    loadCsvFile(`${dataDir}/${WORK_ACTIVITY_FILES.gwaToIwaToDwa}`, (row) => {
      const gwaId = getField(row, ["gwa_element_id", "gwa_id"]);
      const gwaTitleCsv = getField(row, ["gwa_element_name", "gwa_title", "gwa_name"]);
      const iwaId = getField(row, ["iwa_element_id", "iwa_id"]);
      const iwaTitle = getField(row, ["iwa_element_name", "iwa_title", "iwa_name"]);
      const dwaId = getField(row, ["dwa_element_id", "dwa_id"]);
      const dwaTitle = getField(row, ["dwa_element_name", "dwa_title", "dwa_name"]);

      if (gwaId && iwaId && dwaId) {
        // gwaTitles にまだなければ CSV 側で得られた GWA 名をフォールバック登録
        if (gwaTitleCsv && !context.gwaTitles.has(gwaId)) {
          context.gwaTitles.set(gwaId, gwaTitleCsv);
        }

        const list = context.hierarchyMap.get(gwaId) || [];
        list.push({ iwa_id: iwaId, iwa_title: iwaTitle, dwa_id: dwaId, dwa_title: dwaTitle });
        context.hierarchyMap.set(gwaId, list);
      }
    }),

    // 3. task_statements.csv
    loadCsvFile(`${dataDir}/${WORK_ACTIVITY_FILES.taskStatements}`, (row) => {
      const taskId = getField(row, ["task_id", "taskid"]);
      const code = getField(row, ["onetsoc_code", "onet_soc_code"]);
      const statement = getField(row, ["task", "statement", "task_statement"]);
      const categoryId = getField(row, ["task_category_id"]);

      if (taskId && code) {
        context.tasksMap.set(taskId, {
          task_id: taskId,
          onetsoc_code: code,
          statement: statement || undefined,
          task_category_id: categoryId || undefined,
        });
      }
    }),

    // 4. tasks_to_dwas.csv
    loadCsvFile(`${dataDir}/${WORK_ACTIVITY_FILES.tasksToDwas}`, (row) => {
      const taskId = getField(row, ["task_id", "taskid"]);
      const dwaId = getField(row, ["dwa_element_id", "dwa_id", "dwaid"]);

      if (taskId && dwaId) {
        const list = context.dwaToTasksMap.get(dwaId) || [];
        list.push(taskId);
        context.dwaToTasksMap.set(dwaId, list);
      }
    }),

    // 5. task_categories.csv
    loadCsvFile(`${dataDir}/${WORK_ACTIVITY_FILES.taskCategories}`, (row) => {
      const categoryId = getField(row, ["task_category_id"]);
      const categoryName = getField(row, ["task_category", "category_name"]);

      if (categoryId && categoryName) {
        context.taskCategoriesMap.set(categoryId, categoryName);
      }
    }),

    // 6〜9. GWA 要件系 CSV 群
    loadGwaRequirement(WORK_ACTIVITY_FILES.abilitiesToWorkActivities, context.gwaAbilitiesMap),
    loadGwaRequirement(WORK_ACTIVITY_FILES.essentialSkillsToWorkActivities, context.gwaEssentialSkillsMap),
    loadGwaRequirement(WORK_ACTIVITY_FILES.transferableSkillsToWorkActivities, context.gwaTransferableSkillsMap),
    loadGwaRequirement(WORK_ACTIVITY_FILES.workStylesToWorkActivities, context.gwaWorkStylesMap),
  ]);

  return context;
}

/**
 * 全階層（GWA -> IWA -> DWA -> Tasks + 要件）の統合ツリーを構築
 */
export function buildWorkActivitiesTree(context: WorkActivityContext): GwaNode[] {
  const gwaNodes: GwaNode[] = [];

  for (const [gwaId, rawRows] of context.hierarchyMap.entries()) {
    const gwaTitle = context.gwaTitles.get(gwaId) || "";
    const iwaMap = new Map<string, { iwa_title: string; dwasMap: Map<string, DwaNode> }>();

    for (const row of rawRows) {
      let iwaGroup = iwaMap.get(row.iwa_id);
      if (!iwaGroup) {
        iwaGroup = { iwa_title: row.iwa_title, dwasMap: new Map() };
        iwaMap.set(row.iwa_id, iwaGroup);
      }

      if (!iwaGroup.dwasMap.has(row.dwa_id)) {
        const taskIds = context.dwaToTasksMap.get(row.dwa_id) || [];
        const relatedTasks: RelatedTask[] = [];

        for (const taskId of taskIds) {
          const taskInfo = context.tasksMap.get(taskId);
          if (taskInfo) {
            const categoryName = taskInfo.task_category_id
              ? context.taskCategoriesMap.get(taskInfo.task_category_id)
              : undefined;

            relatedTasks.push({
              task_id: taskInfo.task_id,
              onetsoc_code: taskInfo.onetsoc_code,
              ...(taskInfo.statement ? { statement: taskInfo.statement } : {}),
              ...(taskInfo.task_category_id ? { task_category_id: taskInfo.task_category_id } : {}),
              ...(categoryName ? { task_category_name: categoryName } : {}),
            });
          }
        }

        iwaGroup.dwasMap.set(row.dwa_id, {
          dwa_id: row.dwa_id,
          dwa_title: row.dwa_title,
          ...(relatedTasks.length > 0 ? { related_tasks: relatedTasks } : {}),
        });
      }
    }

    const iwas: IwaNode[] = Array.from(iwaMap.entries()).map(([iwa_id, iwaData]) => ({
      iwa_id,
      iwa_title: iwaData.iwa_title,
      dwas: Array.from(iwaData.dwasMap.values()),
    }));

    const abilities = context.gwaAbilitiesMap.get(gwaId);
    const essentialSkills = context.gwaEssentialSkillsMap.get(gwaId);
    const transferableSkills = context.gwaTransferableSkillsMap.get(gwaId);
    const workStyles = context.gwaWorkStylesMap.get(gwaId);

    gwaNodes.push({
      gwa_id: gwaId,
      gwa_title: gwaTitle,
      iwas,
      ...(abilities && abilities.length > 0 ? { required_abilities: abilities } : {}),
      ...(essentialSkills && essentialSkills.length > 0 ? { required_essential_skills: essentialSkills } : {}),
      ...(transferableSkills && transferableSkills.length > 0 ? { required_transferable_skills: transferableSkills } : {}),
      ...(workStyles && workStyles.length > 0 ? { required_work_styles: workStyles } : {}),
    });
  }

  return gwaNodes;
}

export const workActivityTransformer: Transformer<WorkActivityContext, GwaNode[]> = {
  name: "trees",
  loadContext: loadWorkActivityContext,
  getKeys: () => ["work_activities_tree"],
  transform: (key, context) => {
    if (key === "work_activities_tree") {
      return buildWorkActivitiesTree(context);
    }
    return null;
  },
};