export const normalizeFormBody = (body = {}) => {
  const normalized = {};

  for (const [key, value] of Object.entries(body)) {
    normalized[key.trim()] = typeof value === "string" ? value.trim() : value;
  }

  return normalized;
};
