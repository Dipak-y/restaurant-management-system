
import axios from "axios";

const api = axios.create({
  // Keep relative API paths rooted at the site origin, including when the
  // production build was created without VITE_API_BASE_URL.
  baseURL: import.meta.env.VITE_API_BASE_URL || window.location.origin,
});

api.interceptors.request.use((config) => {
  const accessToken = sessionStorage.getItem("access_token");

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

export default api;
