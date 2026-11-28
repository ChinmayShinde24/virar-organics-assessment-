import { api } from "../../api.js";

export const getMyOrders = async () => {
  const response = await api.get("/api/orders");
  return response.data;
};

export const getAdminOrders = async () => {
  const response = await api.get("/api/orders/admin");
  return response.data;
};

export const updateOrderStatus = async (orderId, orderStatus) => {
  const response = await api.patch(`/api/orders/${orderId}/status`, {
    orderStatus,
  });
  return response.data;
};

export const updatePaymentStatus = async (orderId, paymentStatus) => {
  const response = await api.patch(`/api/orders/${orderId}/payment-status`, {
    paymentStatus,
  });
  return response.data;
};

export const checkoutOrder = async () => {
  const response = await api.post("/api/orders/checkout");
  return response.data;
};

export const verifyOrder = async (payload) => {
  const response = await api.post("/api/orders/verify", payload);
  return response.data;
};

export const placeCodOrder = async () => {
  const response = await api.post("/api/orders/cod");
  return response.data;
};

export const cancelOrder = async (orderId) => {
  const response = await api.post(`/api/orders/${orderId}/cancel`);
  return response.data;
};
