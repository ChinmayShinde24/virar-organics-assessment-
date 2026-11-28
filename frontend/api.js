import axios from "axios";
import { clearAuthToken, getAuthToken } from "@/helpers/authToken";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || "");
    const hadBearer = Boolean(
      error.config?.headers?.Authorization ||
        error.config?.headers?.authorization
    );

    // Only drop the stored token when the server rejected our Bearer on a
    // session check — not on login failures or cookie-only 401s.
    const isSessionCheck =
      url.includes("/api/auth/me") || url.includes("/api/auth/logout");

    if (status === 401 && hadBearer && isSessionCheck) {
      clearAuthToken();
    }

    return Promise.reject(error);
  }
);
