import apiUri from "./api";

const apiRefresh = async (originalFn) => {
  try {
    return await originalFn();
  } catch (err) {
    if (err?.response?.status == 401) {
      try {
        await apiUri.post("/api/auth/refresh", {}, { withCredentials: true });
        return await originalFn();
      } catch (refreshErr) {
        throw refreshErr;
      }
    }
    throw err;
  }
};

export default apiRefresh;
