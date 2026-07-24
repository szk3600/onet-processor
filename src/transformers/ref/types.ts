export interface ContentModelItem {
  element_id: string;
  element_name: string;
  description?: string;
}

export interface ScaleItem {
  scale_id: string;
  scale_name: string;
  minimum?: number;
  maximum?: number;
}

export interface LevelScaleAnchor {
  element_id: string;
  scale_id: string;
  anchor_value: number;
  anchor_description: string;
}

export interface JobZoneItem {
  job_zone: number;
  name?: string;
  experience?: string;
  education?: string;
  job_training?: string;
  examples?: string;
  svp_range?: string;
}

export interface CategoryItem {
  category_id: string;
  category_name: string;
}

export interface WorkContextCategoryItem {
  element_id: string;
  category_id: string;
  category_name: string;
}

export interface JobTitleItem {
  onetsoc_code: string;
  title: string;
  alternate_title?: string;
}

export interface RefContext {
  contentModel: ContentModelItem[];
  scales: ScaleItem[];
  anchors: LevelScaleAnchor[];
  jobZones: JobZoneItem[];
  educationCategories: CategoryItem[];
  trainingCategories: CategoryItem[];
  workContextCategories: WorkContextCategoryItem[];
  jobTitles: JobTitleItem[];
}