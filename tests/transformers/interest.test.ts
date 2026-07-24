import { describe, test, expect } from "bun:test";
import { buildCareerInterestDetail } from "@/transformers/interest";
import type { CareerInterestContext } from "@/transformers/interest/types";

describe("Career Interest Transformer", () => {
  test("RIASECタイプ配下にキーワード、活動例、職種例、特定興味領域が正しくマージされること", () => {
    const context: CareerInterestContext = {
      interestTypesMap: new Map([
        [
          "1.B.1.a",
          { interest_type_id: "1.B.1.a", name: "Realistic", description: "Hands-on work" },
        ],
      ]),
      keywordsMap: new Map([["1.B.1.a", ["Practical", "Mechanical"]]]),
      typeToAreaIdsMap: new Map([["1.B.1.a", ["AREA_R1"]]]),
      areaMasterMap: new Map([
        [
          "AREA_R1",
          { specific_interest_area_id: "AREA_R1", name: "Engineering", description: "Building things" },
        ],
      ]),
      typeActivitiesMap: new Map([["1.B.1.a", ["Fix machines"]]]),
      areaActivitiesMap: new Map([["AREA_R1", ["Test engines"]]]),
      typeOccupationsMap: new Map([
        ["1.B.1.a", [{ code: "17-2051.00", title: "Civil Engineers" }]],
      ]),
      areaOccupationsMap: new Map([
        ["AREA_R1", [{ code: "17-2141.00", title: "Mechanical Engineers" }]],
      ]),
    };

    const detail = buildCareerInterestDetail("1.B.1.a", context);

    expect(detail).not.toBeNull();
    expect(detail?.interest_type_id).toBe("1.B.1.a");
    expect(detail?.name).toBe("Realistic");
    expect(detail?.keywords).toEqual(["Practical", "Mechanical"]);
    expect(detail?.illustrative_activities).toEqual(["Fix machines"]);
    expect(detail?.illustrative_occupations).toEqual([{ code: "17-2051.00", title: "Civil Engineers" }]);

    expect(detail?.specific_interest_areas?.length).toBe(1);
    const area = detail?.specific_interest_areas?.[0];
    expect(area?.specific_interest_area_id).toBe("AREA_R1");
    expect(area?.name).toBe("Engineering");
    expect(area?.illustrative_activities).toEqual(["Test engines"]);
    expect(area?.illustrative_occupations).toEqual([{ code: "17-2141.00", title: "Mechanical Engineers" }]);
  });
});