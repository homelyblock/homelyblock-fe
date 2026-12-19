/** Form fields collect a 10-digit Indian mobile starting with 6–9. */
export const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

/**
 * API-compatible: optional +91 or trunk 0, then a 10-digit Indian mobile.
 * Spaces and hyphens are allowed between digits.
 */
export const INDIAN_PHONE_PATTERN =
  /^(?:\+91[\s-]?|91[\s-]?|0)?[6-9](?:[\s-]?[0-9]){9}$/;

export const INDIAN_PHONE_MESSAGE = "Enter a 10-digit Indian mobile number";

export const INDIAN_MOBILE_PLACEHOLDER = "10-digit mobile number";

/** Keep only digits and never more than 10 while typing. */
export function clampIndianMobileInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}

/** True when pasted text is not a plain 10-digit entry, such as +919922328647. */
export function isRejectedIndianMobilePaste(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !/^\d{0,10}$/.test(trimmed);
}

/** Local 10-digit form of a stored number, or empty when unknown. */
export function localIndianMobile(value: string | null | undefined): string {
  if (!value?.trim()) return "";
  const digits = value.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("91") && local.length === 12) local = local.slice(2);
  else if (local.startsWith("0") && local.length === 11) local = local.slice(1);
  return INDIAN_MOBILE_PATTERN.test(local) ? local : clampIndianMobileInput(value);
}

export function isIndianMobile(value: string): boolean {
  return INDIAN_MOBILE_PATTERN.test(value.trim());
}

/** Display a stored Indian number as +91 XXXXX XXXXX. Unknown shapes stay as entered. */
export function formatIndianPhone(value: string | null | undefined): string {
  if (!value?.trim()) return "—";
  const local = localIndianMobile(value);
  if (!INDIAN_MOBILE_PATTERN.test(local)) return value.trim();
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}
