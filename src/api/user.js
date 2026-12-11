import api from "./axios";
import { trackEvent } from "../services/analytics";

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const submitUserNin = async (nin) => {
  try {
    const response = await api.post(
      "/users/nin",
      { ninSlip: nin },
      {
        headers: getAuthHeaders(),
      },
    );
    trackEvent("kyc_submitted", { kyc_type: "buyer_nin" });
    return response;
  } catch (error) {
    trackEvent("kyc_submit_failed", {
      kyc_type: "buyer_nin",
      status: error?.response?.status,
    });
    throw error;
  }
};

export const verifyUserNin = async (nin, config = {}) => {
  const { data } = await api.post("/kyc/nin", { nin }, config);
  return data;
};

export const reverifyUserNin = async (config = {}) => {
  const { data } = await api.post("/kyc/nin/reverify", undefined, {
    ...config,
    headers: { ...getAuthHeaders(), ...config.headers },
  });
  return data;
};

export const updateUserProfile = async (profileData) => {
  const { data } = await api.put("/users/profile", profileData, {
    headers: getAuthHeaders(),
  });
  return data;
};

export const updateUserLocation = async ({ latitude, longitude }) => {
  const { data } = await api.put("/users/location", {
    latitude,
    longitude,
    timestamp: Date.now(),
  });
  return data;
};

// Works for every account type, unlike /provider/:id which rejects businesses.
export const getUserById = async (userId) => {
  const { data } = await api.get(`/users/${userId}`, {
    headers: getAuthHeaders(),
  });
  return data;
};
