import { describe, test, expect } from "bun:test";
import { buildTaxonomyTree } from "@/transformers/taxonomy";
import type { TaxonomyContext } from "@/transformers/taxonomy/types";

describe("Taxonomy Transformer", () => {
  test("SOC階層およびO*NET-SOCが正しくネストツリー構造に変換されること", () => {
    const context: TaxonomyContext = {
      socRecords: new Map([
        ["11-0000", { code: "11-0000", title: "Management Occupations", group: "Major" }],
        ["11-1000", { code: "11-1000", title: "Top Executives", group: "Minor" }],
        ["11-1010", { code: "11-1010", title: "Executive Officials", group: "Broad" }],
        ["11-1011", { code: "11-1011", title: "Chief Executives", group: "Detailed" }],
      ]),
      onetOccupations: new Map([
        ["11-1011.00", { code: "11-1011.00", title: "Chief Executives" }],
        ["11-1011.03", { code: "11-1011.03", title: "Chief Sustainability Officers" }],
      ]),
    };

    const tree = buildTaxonomyTree(context);

    expect(tree.length).toBe(1);
    const major = tree[0];
    expect(major.code).toBe("11-0000");
    expect(major.group).toBe("Major");

    const minor = major.children?.[0];
    expect(minor?.code).toBe("11-1000");

    const broad = minor?.children?.[0];
    expect(broad?.code).toBe("11-1010");

    const detailed = broad?.children?.[0];
    expect(detailed?.code).toBe("11-1011");

    expect(detailed?.children?.length).toBe(2);
    expect(detailed?.children?.[0].code).toBe("11-1011.00");
    expect(detailed?.children?.[1].code).toBe("11-1011.03");
  });
});