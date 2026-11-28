export const generateSku = (name = "", quantityValue, unit = "") => {
  const namePart = name
    .toString()
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")
    .filter(Boolean)
    .slice(0, 3)
    .map((part) => part.slice(0, 3))
    .join("-");

  const qtyPart = `${quantityValue ?? ""}${String(unit).toLowerCase()}`
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  return [namePart, qtyPart].filter(Boolean).join("-");
};
