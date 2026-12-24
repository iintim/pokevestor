import type { Formula } from "../types";
import { membershipUnlocksV2, type MembershipStatus } from "./status";

export function defaultFormulaForMembership(isMember: boolean): Formula {
  return isMember ? "v2" : "v1";
}

export function parseRequestedFormula(raw: string | undefined, isMember: boolean): Formula {
  if (raw === "v1") return "v1";
  if (raw === "v2") return "v2";
  return defaultFormulaForMembership(isMember);
}

/** Free and logged-out visitors keep V1. Active and complimentary members may use the existing V2 list. */
export function resolveFormula(requested: Formula, isMember: boolean): Formula {
  if (requested === "v2" && !isMember) return "v1";
  return requested;
}

export function formulaForViewer(
  raw: string | undefined,
  status: MembershipStatus | null | undefined,
  complimentary?: boolean | null,
): { formula: Formula; requested: Formula; isMember: boolean; v2Blocked: boolean } {
  const isMember = membershipUnlocksV2(status, complimentary);
  const requested = parseRequestedFormula(raw, isMember);
  const formula = resolveFormula(requested, isMember);
  return {
    formula,
    requested,
    isMember,
    v2Blocked: requested === "v2" && !isMember,
  };
}
