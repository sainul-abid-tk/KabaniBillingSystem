import axios from "axios";

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
  withCredentials: true,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("billing:unauthorized"));
    }
    return Promise.reject(error);
  }
);

function unwrap(response) {
  const body = response.data;
  if (body?.success === false) {
    throw new Error(body.message || "Request failed");
  }
  return body?.data ?? body;
}

export const api = {
  get: async (url, config) => unwrap(await http.get(url, config)),
  post: async (url, data, config) => unwrap(await http.post(url, data, config)),
  put: async (url, data, config) => unwrap(await http.put(url, data, config)),
  patch: async (url, data, config) => unwrap(await http.patch(url, data, config)),
  delete: async (url, config) => unwrap(await http.delete(url, config)),
};

export function getErrorMessage(error, fallback = "Something went wrong") {
  return error?.response?.data?.message || error?.message || fallback;
}
