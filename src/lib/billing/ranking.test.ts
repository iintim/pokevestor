import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formulaForViewer, resolveFormula } from "./ranking";

describe("ranking gate", () => {
  it("keeps free and logged-out visitors on V1", () => {
    assert.equal(resolveFormula("v1", false), "v1");
    assert.equal(resolveFormula("v2", false), "v1");
    assert.deepEqual(formulaForViewer(undefined, "none"), {
      formula: "v1",
      requested: "v1",
      isMember: false,
      v2Blocked: false,
    });
    assert.equal(formulaForViewer("v2", "none").formula, "v1");
    assert.equal(formulaForViewer("v2", "past_due").v2Blocked, true);
    assert.equal(formulaForViewer("v2", "canceled").formula, "v1");
  });

  it("gives active members the existing V2 ranking by default", () => {
    assert.deepEqual(formulaForViewer(undefined, "active"), {
      formula: "v2",
      requested: "v2",
      isMember: true,
      v2Blocked: false,
    });
    assert.equal(formulaForViewer("v1", "active").formula, "v1");
    assert.equal(formulaForViewer("v2", "active").formula, "v2");
  });

  it("keeps V2 unlocked for a complimentary member after Stripe cancels", () => {
    assert.deepEqual(formulaForViewer(undefined, "canceled", true), {
      formula: "v2",
      requested: "v2",
      isMember: true,
      v2Blocked: false,
    });
    assert.equal(formulaForViewer("v2", "canceled", true).formula, "v2");
    assert.equal(formulaForViewer("v1", "none", true).formula, "v1");
  });
});
