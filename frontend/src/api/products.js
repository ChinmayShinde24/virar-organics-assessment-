import { api } from "../../api.js";

const multipartConfig = {
  headers: {
    "Content-Type": undefined,
  },
};

export const getCategories = async () => {
  const response = await api.get("/api/categories");
  return response.data;
};

export const createCategory = async (formData) => {
  const response = await api.post("/api/categories", formData, multipartConfig);
  return response.data;
};

export const updateCategory = async (id, formData) => {
  const response = await api.put(
    `/api/categories/${id}`,
    formData,
    multipartConfig
  );
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`/api/categories/${id}`);
  return response.data;
};

export const createProduct = async (formData) => {
  const response = await api.post("/api/products", formData, multipartConfig);
  return response.data;
};

export const getProducts = async (params = {}) => {
  const response = await api.get("/api/products", { params });
  return response.data;
};

export const getProductById = async (id) => {
  const response = await api.get(`/api/products/${id}`);
  return response.data;
};

export const updateProduct = async (id, formData) => {
  const response = await api.put(
    `/api/products/${id}`,
    formData,
    multipartConfig
  );
  return response.data;
};

export const deleteProduct = async (id) => {
  const response = await api.delete(`/api/products/${id}`);
  return response.data;
};
