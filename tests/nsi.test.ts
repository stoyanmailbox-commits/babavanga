import { describe, expect, it } from "vitest";
import { decodeNsi, nsiPeriod, parseNsiCodes, parseNsiData } from "../scripts/lib/nsiOpendata";

describe("NSI open data", () => {
  it("decodes windows-1251 text", () => {
    // "Общо" in windows-1251
    expect(decodeNsi(Buffer.from([0xce, 0xe1, 0xf9, 0xee]))).toBe("Общо");
  });

  it("maps period names", () => {
    expect(nsiPeriod("2023", "Q3")).toBe("2023-Q3");
    expect(nsiPeriod("2023", "M07")).toBe("2023-07");
    expect(nsiPeriod("2023")).toBe("2023");
  });

  it("parses data rows, drops blanks and keeps the latest revision", () => {
    const csv = [
      "RevisionColumn,periods,BUILD_Permit,District_Projection,periods_name,ValueColumn",
      '"r_1","2023","1","BG","Q1","100"',
      '"r_2","2023","1","BG","Q1","120"',
      '"r_2","2023","1","BG","Q2","130"',
      '"r_2","2023","1","BG","Q4",""',
    ].join("\r\n");
    const rows = parseNsiData(csv);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.period === "2023-Q1")!.value).toBe(120);
    expect(rows[0].dims).toEqual({ BUILD_Permit: "1", District_Projection: "BG" });
  });

  it("reads code lists", () => {
    const codes = parseNsiCodes(['Code list,Code,Name bg,Name en', '"District_Projection","","Област","District"', '"District_Projection","SOF","София-град","Sofia-grad"'].join("\n"));
    expect(codes.get("District_Projection")!.get("SOF")).toEqual({ bg: "София-град", en: "Sofia-grad" });
  });

  it("rejects a file without the expected columns", () => {
    expect(() => parseNsiData("a,b\n1,2")).toThrow(/unexpected NSI columns/);
  });
});
