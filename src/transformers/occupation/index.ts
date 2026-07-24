import { loadCsvFile, loadPivotFile, loadCategoryPercentFile, getField } from "@/loaders";
import { OCCUPATION_FILES } from "./schema";
import type { OccupationContext, OccupationDetail } from "./types";
import type { OccupationTask, TaskRating } from "@/types";

import type { Transformer } from "@/transformers/types";

export const occupationTransformer: Transformer<OccupationContext, OccupationDetail> = {
  name: "occupations",
  loadContext: loadOccupationContext,
  getKeys: (context) => Array.from(context.occupationsMap.keys()),
  transform: buildOccupationDetail,
};

function createOccupationContext(): OccupationContext {
  const context: Record<string, any> = {
    occupationsMap: new Map(),
  };

  for (const item of OCCUPATION_FILES.singleFiles) {
    context[item.contextKey] = new Map();
  }
  for (const item of OCCUPATION_FILES.pivotFiles) {
    context[item.contextKey] = new Map();
  }
  for (const item of OCCUPATION_FILES.educationFiles) {
    context[item.contextKey] = new Map();
  }
  context[OCCUPATION_FILES.taskFiles.contextKey] = new Map();

  return context as OccupationContext;
}

export async function loadOccupationContext(dataDir: string): Promise<OccupationContext> {
  const context = createOccupationContext();

  // A. singleFiles
  const singleFileTasks = OCCUPATION_FILES.singleFiles.map((config) => {
    const filePath = `${dataDir}/${config.file}`;
    return loadCsvFile(filePath, (row) => {
      const code = getField(row, ["onetsoc_code", "onet_soc_code"]);
      if (!code) return;

      const targetMap = (context as any)[config.contextKey] as Map<string, any>;

      if (config.type === "string-list") {
        const val = getField(row, config.valueKeys as unknown as string[]);
        if (val) {
          const list = targetMap.get(code) || [];
          list.push(val);
          targetMap.set(code, list);
        }
      } else if (config.type === "object-list") {
        const obj: Record<string, any> = {};
        for (const [key, possibleKeys] of Object.entries(config.fields)) {
          const rawVal = getField(row, possibleKeys as unknown as string[]);
          obj[key] = key === "hot_tech" ? (rawVal.toUpperCase() === "Y" || rawVal.toLowerCase() === "true") : rawVal;
        }
        const list = targetMap.get(code) || [];
        list.push(obj);
        targetMap.set(code, list);
      } else if (config.type === "number-value") {
        const valStr = getField(row, config.valueKeys as unknown as string[]);
        const num = parseInt(valStr, 10);
        if (!isNaN(num)) {
          targetMap.set(code, num);
        }
      }
    });
  });

  // B. pivotFiles
  const pivotFileTasks = OCCUPATION_FILES.pivotFiles.map((config) => {
    const filePath = `${dataDir}/${config.file}`;
    const targetMap = (context as any)[config.contextKey];
    return loadPivotFile(filePath, targetMap);
  });

  // C. educationFiles
  const educationFileTasks = OCCUPATION_FILES.educationFiles.map((config) => {
    const filePath = `${dataDir}/${config.file}`;
    const targetMap = (context as any)[config.contextKey];
    return loadCategoryPercentFile(filePath, targetMap);
  });

  // D. taskFiles (タスク関連3ファイルの結合ロジック)
  const taskMapByOccAndTaskId = new Map<string, Map<string, OccupationTask>>();
  const dwaMapByTaskId = new Map<string, string[]>();
  const ratingMapByTaskId = new Map<string, TaskRating>();

  const SCALE_MAP: Record<string, keyof TaskRating> = {
    IM: "importance",
    FT: "frequency",
    LV: "level",
  };

  const taskFileTasks = [
    // 1) task_statements.csv
    loadCsvFile(`${dataDir}/${OCCUPATION_FILES.taskFiles.statements}`, (row) => {
      const code = getField(row, ["onetsoc_code", "onet_soc_code"]);
      const taskId = getField(row, ["task_id"]);
      const statement = getField(row, ["task", "statement"]);
      const typeRaw = getField(row, ["task_type"]);

      if (code && taskId && statement) {
        let occTasks = taskMapByOccAndTaskId.get(code);
        if (!occTasks) {
          occTasks = new Map();
          taskMapByOccAndTaskId.set(code, occTasks);
        }
        const type = typeRaw.toLowerCase() === "supplemental" ? "Supplemental" : "Core";
        occTasks.set(taskId, {
          task_id: taskId,
          statement,
          type,
          dwa_ids: [],
        });
      }
    }),

   // 2) tasks_to_dwas.csv (ヘッダー表記揺れの吸収: DWA Element ID に対応)
    loadCsvFile(`${dataDir}/${OCCUPATION_FILES.taskFiles.dwaMapping}`, (row) => {
      const taskId = getField(row, ["task_id", "taskid"]);
      const dwaId = getField(row, [
        "dwa_element_id",
        "dwa_id",
        "dwaid",
        "dwa_code",
      ]);

      if (taskId && dwaId) {
        const list = dwaMapByTaskId.get(taskId) || [];
        if (!list.includes(dwaId)) {
          list.push(dwaId);
        }
        dwaMapByTaskId.set(taskId, list);
      }
    }),

    // 3) task_ratings.csv
    loadCsvFile(`${dataDir}/${OCCUPATION_FILES.taskFiles.ratings}`, (row) => {
      const taskId = getField(row, ["task_id"]);
      const scaleId = getField(row, ["scale_id"]).toUpperCase();
      const valStr = getField(row, ["data_value", "value"]);
      const val = parseFloat(valStr);

      if (taskId && scaleId && !isNaN(val)) {
        const targetKey = SCALE_MAP[scaleId];
        if (targetKey) {
          const current = ratingMapByTaskId.get(taskId) || {};
          current[targetKey] = val;
          ratingMapByTaskId.set(taskId, current);
        }
      }
    }),
  ];

  await Promise.all([
    // 主たるファイル (occupation_data.csv)
    loadCsvFile(`${dataDir}/${OCCUPATION_FILES.primary.file}`, (row) => {
      const code = getField(row, ["onetsoc_code", "onet_soc_code", "code"]);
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
    ...singleFileTasks,
    ...pivotFileTasks,
    ...educationFileTasks,
    ...taskFileTasks,
  ]);

  // タスク情報の統合・context.tasksMap への追加
  for (const [code, occTasks] of taskMapByOccAndTaskId.entries()) {
    const tasksList: OccupationTask[] = [];
    for (const [taskId, taskObj] of occTasks.entries()) {
      const dwas = dwaMapByTaskId.get(taskId);
      if (dwas && dwas.length > 0) {
        taskObj.dwa_ids = dwas;
      }

      const ratings = ratingMapByTaskId.get(taskId);
      if (ratings && Object.keys(ratings).length > 0) {
        taskObj.ratings = ratings;
      }

      tasksList.push(taskObj);
    }
    if (tasksList.length > 0) {
      context.tasksMap.set(code, tasksList);
    }
  }

  return context;
}

export function buildOccupationDetail(
  code: string,
  context: OccupationContext
): OccupationDetail | null {
  const occ = context.occupationsMap?.get(code);
  if (!occ) return null;

  const detail: Record<string, any> = {
    code: occ.code,
    title: occ.title,
  };

  if (occ.description) {
    detail.description = occ.description;
  }

  const allSchemas = [
    ...OCCUPATION_FILES.singleFiles,
    ...OCCUPATION_FILES.pivotFiles,
    ...OCCUPATION_FILES.educationFiles,
  ];

  for (const config of allSchemas) {
    const targetMap = (context as any)[config.contextKey] as Map<string, any> | undefined;
    if (!targetMap) continue;

    const val = targetMap.get(code);
    if (val === undefined || val === null) continue;

    if (Array.isArray(val)) {
      if (val.length > 0) {
        detail[config.jsonKey] = val;
      }
    } else {
      detail[config.jsonKey] = val;
    }
  }

  // tasks の動的割り当て
  const tasks = context.tasksMap.get(code);
  if (tasks && tasks.length > 0) {
    detail[OCCUPATION_FILES.taskFiles.jsonKey] = tasks;
  }

  return detail as OccupationDetail;
}