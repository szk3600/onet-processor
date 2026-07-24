// --- SOC Taxonomy ---
export type SOCGroup = 'Major' | 'Minor' | 'Broad' | 'Detailed';

export interface OccupationSummary {
  onetsoc_code: string;
  title: string;
}

export interface TaxonomyNode {
  code: string;
  title: string;
  group: SOCGroup;
  definition?: string;
  children?: TaxonomyNode[];
  occupations?: OccupationSummary[];
}

// --- 職種主体 (Occupation Detail) ---
export interface TaskRating {
  importance?: number;
  frequency?: number;
  level?: number;
}

export interface OccupationTask {
  task_id: string;
  statement: string;
  type: 'Core' | 'Supplemental';
  ratings?: TaskRating;
  dwa_ids: string[];
}

export interface AttributeValue {
  element_id: string;
  importance?: number;
  level?: number;
  value?: number;
}

export interface EducationRequirement {
  category_id: number;
  percent: number;
}

export interface RelatedOccupation {
  code: string;
  title: string;
}

export interface SoftwareSkill {
  example: string;
  hot_tech: boolean;
}

export interface OccupationDetail {
  code: string;
  title: string;
  description?: string;
  sample_of_reported_titles?: string[];
  related_occupations?: RelatedOccupation[];
  job_zone?: number;
  tasks?: OccupationTask[];
  emerging_tasks?: { task_id: string; category: string }[];
  software_skills?: SoftwareSkill[];
  essential_skills?: AttributeValue[];
  transferable_skills?: AttributeValue[];
  essential_knowledge?: AttributeValue[];
  essential_abilities?: AttributeValue[];
  work_context?: AttributeValue[];
  essential_work_styles?: AttributeValue[];
  essential_work_activities?: AttributeValue[];
  education_requirements?: EducationRequirement[];
  training_experience?: EducationRequirement[];
}

// パイプライン内で受け渡すコンテキスト
export interface PipelineContext {
  occupationsMap: Map<string, { title: string; description: string }>;
  sampleTitlesMap: Map<string, string[]>;
  relatedOccupationsMap: Map<string, RelatedOccupation[]>;
  jobZonesMap: Map<string, number>;
  tasksMap: Map<string, OccupationTask[]>;
  emergingTasksMap: Map<string, { task_id: string; category: string }[]>;
  softwareSkillsMap: Map<string, SoftwareSkill[]>;
  pivotDataMaps: Record<string, Map<string, Map<string, { importance?: number; level?: number; value?: number }>>>;
  educationRequirementsMap: Map<string, EducationRequirement[]>;
  trainingExperienceMap: Map<string, EducationRequirement[]>;
}