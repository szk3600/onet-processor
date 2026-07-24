import { loadCsvFile, getField } from "@/loaders";
import type { Transformer } from "@/transformers/types";
import { REF_FILES } from "./schema";
import type { RefContext } from "./types";

export async function loadRefContext(dataDir: string): Promise<RefContext> {
  const context: RefContext = {
    contentModel: [],
    scales: [],
    anchors: [],
    jobZones: [],
    educationCategories: [],
    trainingCategories: [],
    workContextCategories: [],
    jobTitles: [],
  };

  await Promise.all([
    // 1. content_model_reference.csv
    loadCsvFile(`${dataDir}/${REF_FILES.contentModel}`, (row) => {
      const id = getField(row, ["element_id", "elementid"]);
      const name = getField(row, ["element_name", "elementname", "name"]);
      const desc = getField(row, ["description"]);

      if (id && name) {
        context.contentModel.push({
          element_id: id,
          element_name: name,
          ...(desc ? { description: desc } : {}),
        });
      }
    }),

    // 2. scales_reference.csv
    loadCsvFile(`${dataDir}/${REF_FILES.scales}`, (row) => {
      const id = getField(row, ["scale_id", "scaleid"]);
      const name = getField(row, ["scale_name", "scalename", "name"]);
      const min = parseFloat(getField(row, ["minimum", "min"]));
      const max = parseFloat(getField(row, ["maximum", "max"]));

      if (id && name) {
        context.scales.push({
          scale_id: id,
          scale_name: name,
          ...(!isNaN(min) ? { minimum: min } : {}),
          ...(!isNaN(max) ? { maximum: max } : {}),
        });
      }
    }),

    // 3. level_scale_anchors.csv
    loadCsvFile(`${dataDir}/${REF_FILES.anchors}`, (row) => {
      const elementId = getField(row, ["element_id", "elementid"]);
      const scaleId = getField(row, ["scale_id", "scaleid"]);
      const valStr = getField(row, ["anchor_value", "value"]);
      const desc = getField(row, ["anchor_description", "description", "anchor_text"]);
      const val = parseFloat(valStr);

      if (elementId && scaleId && !isNaN(val) && desc) {
        context.anchors.push({
          element_id: elementId,
          scale_id: scaleId,
          anchor_value: val,
          anchor_description: desc,
        });
      }
    }),

    // 4. job_zone_reference.csv
    loadCsvFile(`${dataDir}/${REF_FILES.jobZone}`, (row) => {
      const zoneStr = getField(row, ["job_zone", "jobzone"]);
      const zone = parseInt(zoneStr, 10);
      const name = getField(row, ["name", "title", "job_zone_name"]);
      const exp = getField(row, ["experience"]);
      const edu = getField(row, ["education"]);
      const trn = getField(row, ["job_training", "training"]);
      const ex = getField(row, ["examples"]);
      const svp = getField(row, ["svp_range", "svp"]);

      if (!isNaN(zone)) {
        context.jobZones.push({
          job_zone: zone,
          ...(name ? { name } : {}),
          ...(exp ? { experience: exp } : {}),
          ...(edu ? { education: edu } : {}),
          ...(trn ? { job_training: trn } : {}),
          ...(ex ? { examples: ex } : {}),
          ...(svp ? { svp_range: svp } : {}),
        });
      }
    }),

// 5. education_categories.csv
    loadCsvFile(`${dataDir}/${REF_FILES.educationCategories}`, (row) => {
      const id = getField(row, ["category", "category_id"]);
      const name = getField(row, [
        "category_description",
        "category_name",
        "description",
        "name",
      ]);

      if (id && name) {
        context.educationCategories.push({
          category_id: id,
          category_name: name,
        });
      }
    }),

    // 6. training_and_experience_categories.csv
    loadCsvFile(`${dataDir}/${REF_FILES.trainingCategories}`, (row) => {
      const id = getField(row, ["category", "category_id"]);
      const name = getField(row, [
        "category_description",
        "category_name",
        "description",
        "name",
      ]);

      if (id && name) {
        context.trainingCategories.push({
          category_id: id,
          category_name: name,
        });
      }
    }),

    // 7. work_context_categories.csv
    loadCsvFile(`${dataDir}/${REF_FILES.workContextCategories}`, (row) => {
      const elementId = getField(row, ["element_id", "elementid"]);
      const categoryId = getField(row, ["category", "category_id"]);
      const name = getField(row, [
        "category_description",
        "category_name",
        "description",
        "name",
      ]);

      if (elementId && categoryId && name) {
        context.workContextCategories.push({
          element_id: elementId,
          category_id: categoryId,
          category_name: name,
        });
      }
    }),
    // 8. job_titles.csv
    loadCsvFile(`${dataDir}/${REF_FILES.jobTitles}`, (row) => {
      const code = getField(row, ["onetsoc_code", "onet_soc_code", "code"]);
      const title = getField(row, ["title", "job_title"]);
      const altTitle = getField(row, ["alternate_title", "alt_title"]);

      if (code && title) {
        context.jobTitles.push({
          onetsoc_code: code,
          title,
          ...(altTitle ? { alternate_title: altTitle } : {}),
        });
      }
    }),
  ]);

  return context;
}

export const refTransformer: Transformer<RefContext, any> = {
  name: "ref",
  loadContext: loadRefContext,
  getKeys: () => [
    "content_model_reference",
    "scales_reference",
    "level_scale_anchors",
    "job_zone_reference",
    "education_categories",
    "training_and_experience_categories",
    "work_context_categories",
    "job_titles",
  ],
  transform: (key, context) => {
    switch (key) {
      case "content_model_reference":
        return context.contentModel;
      case "scales_reference":
        return context.scales;
      case "level_scale_anchors":
        return context.anchors;
      case "job_zone_reference":
        return context.jobZones;
      case "education_categories":
        return context.educationCategories;
      case "training_and_experience_categories":
        return context.trainingCategories;
      case "work_context_categories":
        return context.workContextCategories;
      case "job_titles":
        return context.jobTitles;
      default:
        return null;
    }
  },
};