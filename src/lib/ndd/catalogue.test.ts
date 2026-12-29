import { describe, expect, it } from "bun:test";
import { guidedNddTests } from "./guided-checks";
import { extendedGuidedNddTests, extendedDeviceNddTests } from "./extended-checks";

describe("NDD catalogue scope", () => {
  const voice = extendedGuidedNddTests.filter((test) => test.id.startsWith("VOI-"));
  const additionalGuided = extendedGuidedNddTests.filter((test) => !test.id.startsWith("VOI-"));

  it("retains all five documented suite counts", () => {
    expect(guidedNddTests).toHaveLength(20);
    expect(voice).toHaveLength(49);
    expect(additionalGuided).toHaveLength(144);
    expect(extendedDeviceNddTests).toHaveLength(11);
    // Phase 1 contributes seven automated visible checks.
    expect(7 + guidedNddTests.length + voice.length + additionalGuided.length + extendedDeviceNddTests.length).toBe(231);
  });

  it("keeps every guided and Android check ID unique", () => {
    const ids = [
      ...guidedNddTests,
      ...extendedGuidedNddTests,
      ...extendedDeviceNddTests,
    ].map((test) => test.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
