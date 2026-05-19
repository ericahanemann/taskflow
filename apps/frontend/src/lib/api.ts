import axios from "axios";

/**
 * @constant api
 * @description Axios instance configured for backend API calls with httpOnly cookie credentials.
 * Automatically redirects to /login on 401 responses (except when already on auth routes).
 */
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "/api",
  withCredentials: true,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined" && error?.response?.status === 401) {
      const onAuthRoute =
        window.location.pathname.startsWith("/login") ||
        window.location.pathname.startsWith("/register");

      if (!onAuthRoute) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  },
);
