import { describe, expect, it } from "vitest";
import { parseLicenseReport } from "./report.mjs";

const validReport = {
  MIT: [
    {
      name: "example-package",
      license: "MIT",
      versions: ["1.2.3"],
      paths: ["/repo/node_modules/example-package"],
    },
  ],
};

describe("dependency license report validation", () => {
  it("accepts a valid report", () => {
    expect(parseLicenseReport(JSON.stringify(validReport))).toEqual(validReport);
  });

  it.each(["", "{", "null", "[]", "{}", "false", '"report"'])(
    "rejects malformed or empty JSON report %s",
    (input) => {
      expect(() => parseLicenseReport(input)).toThrow();
    },
  );

  it.each([
    { ...validReport, MIT: [] },
    { MIT: [{ ...validReport.MIT[0], versions: [] }] },
    { MIT: [{ ...validReport.MIT[0], versions: ["latest"] }] },
    { MIT: [{ ...validReport.MIT[0], versions: ["1.2.3", "1.2.3"] }] },
    { MIT: [{ ...validReport.MIT[0], paths: [] }] },
    { MIT: [{ ...validReport.MIT[0], paths: ["relative/path"] }] },
    { MIT: [{ ...validReport.MIT[0], name: "../example-package" }] },
    { MIT: [{ ...validReport.MIT[0], license: "Apache-2.0" }] },
  ])("rejects invalid report structure or package metadata", (report) => {
    expect(() => parseLicenseReport(JSON.stringify(report))).toThrow();
  });

  it("rejects the same package version with conflicting license records", () => {
    expect(() =>
      parseLicenseReport(
        JSON.stringify({
          ...validReport,
          ISC: [{ ...validReport.MIT[0], license: "ISC" }],
        }),
      ),
    ).toThrow(/Conflicting license records/);
  });
});
