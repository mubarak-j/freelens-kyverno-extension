import { describe, expect, it } from "vitest";
import { classifyProbe } from "./access";

const signal = new AbortController().signal;

const rejected = (reason: unknown): PromiseRejectedResult => ({ status: "rejected", reason });

// The shapes a failed request rejects with (SPEC-0002, F3): the Kubernetes `Status` of a 403 on a GET, and an error
// with a public `code`, as `JsonApiErrorParsed` has.
const status = (code: number, message = "denied") => ({
  kind: "Status",
  apiVersion: "v1",
  status: "Failure",
  code,
  message,
});

describe("classifyProbe", () => {
  it("classifies a success as Allowed", () => {
    expect(classifyProbe({ status: "fulfilled", value: [] }, signal)).toEqual({ access: "allowed" });
  });

  it("classifies a plain 403 Status as Denied", () => {
    expect(classifyProbe(rejected(status(403)), signal)).toEqual({ access: "denied" });
  });

  it("classifies a text answer as Failed", () => {
    expect(classifyProbe(rejected("403 Forbidden"), signal)).toEqual({ access: "failed", message: "403 Forbidden" });
  });

  it("classifies 404 as Not installed", () => {
    expect(classifyProbe(rejected(status(404)), signal)).toEqual({ access: "not-installed" });
  });

  it("classifies another code as Failed", () => {
    expect(classifyProbe(rejected(status(500, "etcd is down")), signal)).toEqual({
      access: "failed",
      message: "etcd is down",
    });
  });

  it("classifies an error without a Status as Failed", () => {
    expect(classifyProbe(rejected(new TypeError("Failed to fetch")), signal)).toEqual({
      access: "failed",
      message: "Failed to fetch",
    });
  });

  it("ignores an aborted answer", () => {
    const controller = new AbortController();

    controller.abort();

    expect(classifyProbe(rejected(status(403)), controller.signal)).toBeUndefined();
    expect(classifyProbe({ status: "fulfilled", value: [] }, controller.signal)).toBeUndefined();
  });
});
