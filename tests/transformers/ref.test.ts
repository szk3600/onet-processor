import { describe, test, expect } from "bun:test";
import { refTransformer } from "@/transformers/ref";
import type { RefContext } from "@/transformers/ref/types";

describe("Ref Transformer", () => {
  test("各参照マスタが対応するキーに応じて正しい配列を出力すること", () => {
    const context: RefContext = {
      contentModel: [{ element_id: "1.A.1.a", element_name: "Oral Comprehension" }],
      scales: [{ scale_id: "IM", scale_name: "Importance", minimum: 1, maximum: 5 }],
      anchors: [
        { element_id: "1.A.1.a", scale_id: "LV", anchor_value: 2, anchor_description: "Understand a TV news story" },
      ],
      jobZones: [{ job_zone: 1, name: "Little or No Preparation Needed" }],
      educationCategories: [{ category_id: "1", category_name: "Less than a High School Diploma" }],
      trainingCategories: [{ category_id: "1", category_name: "None" }],
      workContextCategories: [
        { element_id: "4.C.1.a.2.c", category_id: "1", category_name: "Outdoors, exposed to weather" },
      ],
      jobTitles: [{ onetsoc_code: "11-1011.00", title: "Chief Executives" }],
    };

    expect(refTransformer.transform("content_model_reference", context)).toHaveLength(1);
    expect(refTransformer.transform("scales_reference", context)).toHaveLength(1);
    expect(refTransformer.transform("level_scale_anchors", context)).toHaveLength(1);
    expect(refTransformer.transform("job_zone_reference", context)).toHaveLength(1);
    expect(refTransformer.transform("education_categories", context)).toHaveLength(1);
    expect(refTransformer.transform("training_and_experience_categories", context)).toHaveLength(1);
    expect(refTransformer.transform("work_context_categories", context)).toHaveLength(1);
    expect(refTransformer.transform("job_titles", context)).toHaveLength(1);
  });
});