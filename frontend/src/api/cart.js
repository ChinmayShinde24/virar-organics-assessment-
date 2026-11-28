import { api } from "../../api.js";

export const getCart = async () => {
  const response = await api.get("/api/cart");
  return response.data;
};

export const addToCart = async ({ productId, variantId, quantity = 1 }) => {
  const response = await api.post("/api/cart/items", {
    productId,
    variantId,
    quantity,
  });
  return response.data;
};

export const decrementCartItem = async ({
  productId,
  variantId,
  quantity = 1,
}) => {
  const response = await api.post("/api/cart/items/decrement", {
    productId,
    variantId,
    quantity,
  });
  return response.data;
};
