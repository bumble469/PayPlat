import axios from "axios";

const apiUri = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json"
    }
})
apiUri.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase();

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = document.cookie
      .split("; ")
      .find(c => c.startsWith("csrf_token="))
      ?.split("=")[1];

    if (csrf) {
      config.headers["x-csrf-token"] = csrf;
    }
  }

  return config;
});

export default apiUri;