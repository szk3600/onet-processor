import type {
  AttributeValue,
  EducationRequirement,
  OccupationTask,
  RelatedOccupation,
  SoftwareSkill,
} from "@/types";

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
  survey_booklet_locations?: string[];
}

export interface OccupationContext {
  occupationsMap: Map<string, { code: string; title: string; description?: string }>;
  sampleTitlesMap: Map<string, string[]>;
  relatedOccupationsMap: Map<string, RelatedOccupation[]>;
  jobZonesMap: Map<string, number>;
  emergingTasksMap: Map<string, { task_id: string; category: string }[]>;
  softwareSkillsMap: Map<string, SoftwareSkill[]>;
  surveyLocationsMap: Map<string, string[]>;
  skillsMap: Map<string, AttributeValue[]>;
  transferableSkillsMap: Map<string, AttributeValue[]>;
  knowledgeMap: Map<string, AttributeValue[]>;
  abilitiesMap: Map<string, AttributeValue[]>;
  workContextMap: Map<string, AttributeValue[]>;
  workStylesMap: Map<string, AttributeValue[]>;
  workActivitiesMap: Map<string, AttributeValue[]>;
  educationMap: Map<string, EducationRequirement[]>;
  trainingMap: Map<string, EducationRequirement[]>;
  tasksMap: Map<string, OccupationTask[]>;
}