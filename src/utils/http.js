import axios from "axios";
import config from "@/config";

// API client. Requests go to the same-origin /api/v1 proxy; the session
// lives in httpOnly cookies, so no token is handled here. On 401 the
// session is refreshed once and the request retried.
let refreshing = null;

const refreshSession = () => {
  refreshing ??= axios
    .post("/api/refresh-token")
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

const goToLogin = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("user");
  window.location.href = "/";
};

const http = (headerType = "json", baseURL = config.api_base) => {
  const client = axios.create({
    baseURL,
    headers: headerType === "json" ? { "Content-Type": "application/json" } : {},
    withCredentials: true,
  });

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config;
      if (error.response?.status === 401 && !original._retried) {
        original._retried = true;
        try {
          await refreshSession();
          return client(original);
        } catch {
          goToLogin();
        }
      }
      if (error.response?.status !== 500) {
        return Promise.reject(error.response?.data ?? error);
      }
      return Promise.reject(error);
    },
  );

  const multipart = (isFormData) =>
    isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : {};

  return {
    get: (path) => client.get(path).then((r) => r.data),
    post: (path, payload, isFormData = false) =>
      client.post(path, payload, multipart(isFormData)).then((r) => r.data),
    put: (path, payload, isFormData = false) =>
      client.put(path, payload, multipart(isFormData)).then((r) => r.data),
    patch: (path, payload) => client.patch(path, payload).then((r) => r.data),
    delete: (path, data) =>
      client.delete(path, data ? { data } : undefined).then((r) => r?.data),
  };
};

export const logout = async () => {
  await axios.post("/api/logout").catch(() => {});
  if (typeof window !== "undefined") localStorage.clear();
};

export default http;
