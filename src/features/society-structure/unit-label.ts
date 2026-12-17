import type { Unit } from "./types";

/** Dropdown / list label that disambiguates same flat numbers across wings. */
export function formatUnitLabel(
  unit: Pick<Unit, "unitNumber" | "buildingName">,
): string {
  const building = unit.buildingName?.trim();
  if (building) {
    return `${building} – ${unit.unitNumber}`;
  }
  return unit.unitNumber;
}
