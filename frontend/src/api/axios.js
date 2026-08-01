import axios from "axios";

const api = axios.create({
  // Frontend and backend are served from the same Render domain.
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("admin_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
