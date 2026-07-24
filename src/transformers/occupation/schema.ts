/**
 * Occupation Transformer で使用する全 18 ファイルの宣言的データマッピング定義 (v30.3 準拠)
 */
export const OCCUPATION_FILES = {
  // 1. 主たるファイル
  primary: {
    file: "occupation_data.csv",
  },

  // 2. 単体属性ファイル群
  singleFiles: [
    {
      file: "sample_of_reported_titles.csv",
      jsonKey: "sample_of_reported_titles",
      contextKey: "sampleTitlesMap",
      type: "string-list",
      valueKeys: ["reported_job_title", "title"],
    },
    {
      file: "related_occupations.csv",
      jsonKey: "related_occupations",
      contextKey: "relatedOccupationsMap",
      type: "object-list",
      fields: {
        code: ["related_onetsoc_code", "related_code"],
        title: ["related_title", "title"],
      },
    },
    {
      file: "job_zones.csv",
      jsonKey: "job_zone",
      contextKey: "jobZonesMap",
      type: "number-value",
      valueKeys: ["job_zone"],
    },
    {
      file: "emerging_tasks.csv",
      jsonKey: "emerging_tasks",
      contextKey: "emergingTasksMap",
      type: "object-list",
      fields: {
        task_id: ["task_id"],
        category: ["category", "emerging_task_category"],
      },
    },
    {
      file: "software_skills.csv",
      jsonKey: "software_skills",
      contextKey: "softwareSkillsMap",
      type: "object-list",
      fields: {
        example: ["example"],
        hot_tech: ["hot_technology", "hot_tech"],
      },
    },
    {
      file: "survey_booklet_locations.csv",
      jsonKey: "survey_booklet_locations",
      contextKey: "surveyLocationsMap",
      type: "string-list",
      valueKeys: ["element_id", "location"],
    },
  ],

  // 3. ピボット集約属性ファイル群 (AttributeValue 形式: importance / level / value)
  pivotFiles: [
    {
      file: "essential_skills.csv",
      jsonKey: "essential_skills",
      contextKey: "skillsMap",
    },
    {
      file: "transferable_skills.csv",
      jsonKey: "transferable_skills",
      contextKey: "transferableSkillsMap",
    },
    {
      file: "knowledge.csv",
      jsonKey: "essential_knowledge",
      contextKey: "knowledgeMap",
    },
    {
      file: "abilities.csv",
      jsonKey: "essential_abilities",
      contextKey: "abilitiesMap",
    },
    {
      file: "work_context.csv",
      jsonKey: "work_context",
      contextKey: "workContextMap",
    },
    {
      file: "work_styles.csv",
      jsonKey: "essential_work_styles",
      contextKey: "workStylesMap",
    },
    {
      file: "work_activities.csv",
      jsonKey: "essential_work_activities",
      contextKey: "workActivitiesMap",
    },
  ],

  // 4. 教育・訓練要件ファイル群 (EducationRequirement 形式: category_id / percent)
  educationFiles: [
    {
      file: "education.csv",
      jsonKey: "education_requirements",
      contextKey: "educationMap",
    },
    {
      file: "training_and_experience.csv",
      jsonKey: "training_experience",
      contextKey: "trainingMap",
    },
  ],

  // 5. 階層型タスク関連ファイル群 (Task -> DWA / Rating 結合)
  taskFiles: {
    statements: "task_statements.csv",
    ratings: "task_ratings.csv",
    dwaMapping: "tasks_to_dwas.csv",
    jsonKey: "tasks",
    contextKey: "tasksMap",
  },
} as const;