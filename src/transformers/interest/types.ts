export interface IllustrativeOccupation {
  code: string;
  title: string;
}

export interface SpecificInterestArea {
  specific_interest_area_id: string;
  name: string;
  description?: string;
  illustrative_activities?: string[];
  illustrative_occupations?: IllustrativeOccupation[];
}

export interface CareerInterestDetail {
  interest_type_id: string;
  name: string;
  description?: string;
  keywords?: string[];
  illustrative_activities?: string[];
  illustrative_occupations?: IllustrativeOccupation[];
  specific_interest_areas?: SpecificInterestArea[];
}

export interface CareerInterestContext {
  interestTypesMap: Map<string, { interest_type_id: string; name: string; description?: string }>;
  keywordsMap: Map<string, string[]>;
  typeToAreaIdsMap: Map<string, string[]>;
  areaMasterMap: Map<string, { specific_interest_area_id: string; name: string; description?: string }>;
  
  // Illustrative Activities (type_id / area_id の両方をターゲットにする)
  typeActivitiesMap: Map<string, string[]>;
  areaActivitiesMap: Map<string, string[]>;

  // Illustrative Occupations (type_id / area_id の両方をターゲットにする)
  typeOccupationsMap: Map<string, IllustrativeOccupation[]>;
  areaOccupationsMap: Map<string, IllustrativeOccupation[]>;
}