import { api } from "../../api.js";

export const createLead = async (payload) => {
  const response = await api.post("/api/leads", payload);
  return response.data;
};

export const getMyLeads = async () => {
  const response = await api.get("/api/leads/me");
  return response.data;
};

export const getLeads = async () => {
  const response = await api.get("/api/leads");
  return response.data;
};

export const updateLeadStatus = async (leadId, status) => {
  const response = await api.patch(`/api/leads/${leadId}/status`, { status });
  return response.data;
};

export const addLeadNote = async (leadId, payload) => {
  const response = await api.post(`/api/leads/${leadId}/notes`, payload);
  return response.data;
};
