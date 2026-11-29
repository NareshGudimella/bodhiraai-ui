/**
 * Country and state choices for address forms (not in legacy, 2026-11-29). Values are the plain names the
 * API already stores as text; a stored value that isn't listed is still offered (see `withCurrent`).
 */

/** The 28 states and 8 union territories of India. */
export const INDIA_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
] as const;

/** India first (the default), then the countries Bodhira is most likely to serve, alphabetically. */
export const COUNTRIES = [
  "India",
  "Australia", "Bahrain", "Bangladesh", "Bhutan", "Canada", "France", "Germany", "Indonesia", "Ireland", "Japan",
  "Kenya", "Kuwait", "Malaysia", "Maldives", "Mauritius", "Nepal", "Netherlands", "New Zealand", "Nigeria", "Oman",
  "Philippines", "Qatar", "Saudi Arabia", "Singapore", "South Africa", "Sri Lanka", "Thailand", "United Arab Emirates",
  "United Kingdom", "United States",
] as const;

/** The list plus a stored value that isn't in it, so editing never drops existing data. */
export const withCurrent = (list: readonly string[], current?: string | null) =>
  current && !list.some((x) => x.toLowerCase() === current.toLowerCase()) ? [current, ...list] : [...list];

export const isIndia = (country?: string | null) => !country || country.trim().toLowerCase() === "india";
