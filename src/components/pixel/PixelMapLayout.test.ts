import { describe, expect, it } from "vitest";
import { routeLineState } from "./mapRouteLine";

describe("routeLineState", () => {
  it("marks only the selected branch as traversed", () => {
    expect(routeLineState("start", "left", "left", ["start"])).toBe("resolved");
    expect(routeLineState("start", "right", "left", ["start"])).toBe("default");
  });

  it("marks available outgoing branches as active", () => {
    expect(routeLineState("start", "left", "start", [])).toBe("active");
  });
});
