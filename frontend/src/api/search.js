import { api } from "../../api.js";

export const searchCatalog = async (q, limit = 8) => {
  const response = await api.get("/api/search", {
    params: { q, limit },
  });
  return response.data;
};
