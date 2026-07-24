export interface RelatedTask {
  task_id: string;
  onetsoc_code: string;
  statement?: string;
  task_category_id?: string;
  task_category_name?: string;
}

export interface DwaNode {
  dwa_id: string;
  dwa_title: string;
  related_tasks?: RelatedTask[];
}

export interface IwaNode {
  iwa_id: string;
  iwa_title: string;
  dwas: DwaNode[];
}

export interface RequiredElement {
  element_id: string;
  element_name?: string;
}

export interface GwaNode {
  gwa_id: string; // 例: "4.A.1.a"
  gwa_title: string;
  iwas: IwaNode[];
  required_abilities?: RequiredElement[];
  required_essential_skills?: RequiredElement[];
  required_transferable_skills?: RequiredElement[];
  required_work_styles?: RequiredElement[];
}

export interface WorkActivityContext {
  // GWA -> IWA -> DWA マッピングのローデータ
  hierarchyMap: Map<string, Array<{ iwa_id: string; iwa_title: string; dwa_id: string; dwa_title: string }>>;
  // GWA タイトルマップ
  gwaTitles: Map<string, string>;
  // Task Statement マップ (task_id -> { statement, onetsoc_code })
  tasksMap: Map<string, { task_id: string; onetsoc_code: string; statement?: string; task_category_id?: string }>;
  // Task Category マップ (task_category_id -> category_name)
  taskCategoriesMap: Map<string, string>;
  // DWA -> Task ID 配列
  dwaToTasksMap: Map<string, string[]>;
  // GWA -> 各種要件エレメント
  gwaAbilitiesMap: Map<string, RequiredElement[]>;
  gwaEssentialSkillsMap: Map<string, RequiredElement[]>;
  gwaTransferableSkillsMap: Map<string, RequiredElement[]>;
  gwaWorkStylesMap: Map<string, RequiredElement[]>;
}