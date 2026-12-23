import { describe, expect, it } from "vitest";
import { classifyResourceReport } from "./resource-report";

import type { PolicyReport } from "./policyreport/policyreport-v1alpha2";

const signal = new AbortController().signal;
const report = { metadata: { name: "uid" } } as PolicyReport;
const rejected = (code: number): PromiseRejectedResult => ({ status: "rejected", reason: { code, message: "no" } });

describe("classifyResourceReport", () => {
  it("returns the first item of the list", () => {
    expect(classifyResourceReport({ status: "fulfilled", value: [report] }, signal)).toEqual({
      state: "found",
      report,
    });
  });

  it("classifies an empty list as no results", () => {
    expect(classifyResourceReport({ status: "fulfilled", value: [] }, signal)).toEqual({ state: "none" });
    expect(classifyResourceReport({ status: "fulfilled", value: null }, signal)).toEqual({ state: "none" });
  });

  it("classifies the errors by status code", () => {
    expect(classifyResourceReport(rejected(403), signal)).toEqual({ state: "denied" });
    expect(classifyResourceReport(rejected(404), signal)).toEqual({ state: "not-installed" });
    expect(classifyResourceReport(rejected(500), signal)).toEqual({ state: "failed", message: "no" });
  });

  it("ignores the answer of an aborted request", () => {
    const controller = new AbortController();

    controller.abort();
    expect(classifyResourceReport({ status: "fulfilled", value: [report] }, controller.signal)).toBeUndefined();
  });
});
