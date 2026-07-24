import { loadCsvFile, getField } from "@/loaders";
import type { Transformer } from "@/transformers/types";
import { INTEREST_FILES } from "./schema";
import type {
  CareerInterestContext,
  CareerInterestDetail,
  SpecificInterestArea,
  IllustrativeOccupation,
} from "./types";

export async function loadCareerInterestContext(dataDir: string): Promise<CareerInterestContext> {
  const context: CareerInterestContext = {
    interestTypesMap: new Map(),
    keywordsMap: new Map(),
    typeToAreaIdsMap: new Map(),
    areaMasterMap: new Map(),
    typeActivitiesMap: new Map(),
    areaActivitiesMap: new Map(),
    typeOccupationsMap: new Map(),
    areaOccupationsMap: new Map(),
  };

  await Promise.all([
    // 1. career_interest_types.csv (RIASECマスタ抽出: 重複を排除してユニークなElement ID/Nameを保持)
    loadCsvFile(`${dataDir}/${INTEREST_FILES.primary}`, (row) => {
      const id = getField(row, ["element_id", "elementid", "interest_type_id"]);
      const name = getField(row, ["element_name", "elementname", "name"]);

      if (id && name && !context.interestTypesMap.has(id)) {
        context.interestTypesMap.set(id, {
          interest_type_id: id,
          name: name,
        });
      }
    }),

    // 2. career_interest_type_keywords.csv
    loadCsvFile(`${dataDir}/${INTEREST_FILES.keywords}`, (row) => {
      const typeId = getField(row, ["element_id", "elementid", "interest_type_id"]);
      const keyword = getField(row, ["keyword", "keyword_name"]);

      if (typeId && keyword) {
        const list = context.keywordsMap.get(typeId) || [];
        if (!list.includes(keyword)) list.push(keyword);
        context.keywordsMap.set(typeId, list);
      }
    }),

    // 3. specific_interest_areas_to_career_interest_types.csv
    loadCsvFile(`${dataDir}/${INTEREST_FILES.areaMapping}`, (row) => {
      const areaId = getField(row, [
        "specific_interest_areas_element_id",
        "specific_interest_area_id",
        "area_id",
      ]);
      const typeId = getField(row, [
        "career_interest_types_element_id",
        "career_interest_type_id",
        "interest_type_id",
      ]);

      if (typeId && areaId) {
        const list = context.typeToAreaIdsMap.get(typeId) || [];
        if (!list.includes(areaId)) list.push(areaId);
        context.typeToAreaIdsMap.set(typeId, list);
      }
    }),

    // 4. specific_interest_areas.csv (特定興味領域マスタ抽出)
    loadCsvFile(`${dataDir}/${INTEREST_FILES.areaMaster}`, (row) => {
      const areaId = getField(row, ["element_id", "elementid", "specific_interest_area_id"]);
      const name = getField(row, ["element_name", "elementname", "name"]);

      if (areaId && name && !context.areaMasterMap.has(areaId)) {
        context.areaMasterMap.set(areaId, {
          specific_interest_area_id: areaId,
          name: name,
        });
      }
    }),

    // 5. interests_illustrative_activities.csv
    loadCsvFile(`${dataDir}/${INTEREST_FILES.activities}`, (row) => {
      const elementId = getField(row, ["element_id", "elementid"]);
      const interestType = getField(row, ["interest_type"]); // "Career Type" or "Specific Interest Area"
      const activity = getField(row, ["activity", "illustrative_activity", "statement"]);

      if (elementId && activity) {
        if (interestType.toLowerCase().includes("career")) {
          const list = context.typeActivitiesMap.get(elementId) || [];
          if (!list.includes(activity)) list.push(activity);
          context.typeActivitiesMap.set(elementId, list);
        } else {
          const list = context.areaActivitiesMap.get(elementId) || [];
          if (!list.includes(activity)) list.push(activity);
          context.areaActivitiesMap.set(elementId, list);
        }
      }
    }),

    // 6. interests_illustrative_occupations.csv
    loadCsvFile(`${dataDir}/${INTEREST_FILES.occupations}`, (row) => {
      const elementId = getField(row, ["element_id", "elementid"]);
      const interestType = getField(row, ["interest_type"]);
      const code = getField(row, ["onet_soc_code", "onetsoc_code", "code"]);
      const title = getField(row, ["title", "occupation_title"]);

      if (elementId && code && title) {
        const occ: IllustrativeOccupation = { code, title };

        if (interestType.toLowerCase().includes("career")) {
          const list = context.typeOccupationsMap.get(elementId) || [];
          if (!list.some((item) => item.code === code)) list.push(occ);
          context.typeOccupationsMap.set(elementId, list);
        } else {
          const list = context.areaOccupationsMap.get(elementId) || [];
          if (!list.some((item) => item.code === code)) list.push(occ);
          context.areaOccupationsMap.set(elementId, list);
        }
      }
    }),
  ]);

  return context;
}

export function buildCareerInterestDetail(
  typeId: string,
  context: CareerInterestContext
): CareerInterestDetail | null {
  const master = context.interestTypesMap.get(typeId);
  if (!master) return null;

  const keywords = context.keywordsMap.get(typeId);
  const typeActivities = context.typeActivitiesMap.get(typeId);
  const typeOccupations = context.typeOccupationsMap.get(typeId);

  // 特定興味領域 (Specific Interest Areas) の組み立て
  const areaIds = context.typeToAreaIdsMap.get(typeId) || [];
  const specificAreas: SpecificInterestArea[] = [];

  for (const areaId of areaIds) {
    const areaMaster = context.areaMasterMap.get(areaId);
    if (!areaMaster) continue;

    const areaActivities = context.areaActivitiesMap.get(areaId);
    const areaOccupations = context.areaOccupationsMap.get(areaId);

    specificAreas.push({
      specific_interest_area_id: areaId,
      name: areaMaster.name,
      ...(areaMaster.description ? { description: areaMaster.description } : {}),
      ...(areaActivities && areaActivities.length > 0 ? { illustrative_activities: areaActivities } : {}),
      ...(areaOccupations && areaOccupations.length > 0 ? { illustrative_occupations: areaOccupations } : {}),
    });
  }

  return {
    interest_type_id: master.interest_type_id,
    name: master.name,
    ...(master.description ? { description: master.description } : {}),
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    ...(typeActivities && typeActivities.length > 0 ? { illustrative_activities: typeActivities } : {}),
    ...(typeOccupations && typeOccupations.length > 0 ? { illustrative_occupations: typeOccupations } : {}),
    ...(specificAreas.length > 0 ? { specific_interest_areas: specificAreas } : {}),
  };
}

export const interestTransformer: Transformer<CareerInterestContext, CareerInterestDetail> = {
  name: "interests",
  loadContext: loadCareerInterestContext,
  getKeys: (context) => Array.from(context.interestTypesMap.keys()),
  transform: buildCareerInterestDetail,
};