import { describe, test, expect } from "bun:test";
import { parseCsvLine } from "../../src/parser/csvStream";

describe("CSV Stream Parser Module", () => {
  test("TS-PA-002: ダブルクォートで囲まれたカンマを含む行が列ズレせずに正しくパースされること", () => {
    const csvLine = `20461,"Analyze financial data, including investments and funding",4.A.4.a.7.c.1`;
    const cells = parseCsvLine(csvLine, ",");

    expect(cells).toHaveLength(3);
    expect(cells[0]).toBe("20461");
    expect(cells[1]).toBe("Analyze financial data, including investments and funding");
    expect(cells[2]).toBe("4.A.4.a.7.c.1");
  });

  test("TS-PA-003: エスケープされたダブルクォートが含まれる行が正しく分割されること", () => {
    const csvLine = `101,"Executive ""Chief"" Officer",11-1011.00`;
    const cells = parseCsvLine(csvLine, ",");

    expect(cells).toHaveLength(3);
    expect(cells[0]).toBe("101");
    expect(cells[1]).toBe('Executive "Chief" Officer');
    expect(cells[2]).toBe("11-1011.00");
  });
});