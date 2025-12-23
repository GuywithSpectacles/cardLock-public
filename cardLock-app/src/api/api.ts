import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AuthResponse,
  LogoutResponse,
  RefreshTokenResponse,
} from "../types";

const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const api = axios.create({
  baseURL: VITE_API_BASE_URL,
  withCredentials: true,
});

let isRefreshing = false;
let refreshingPromise: Promise<any> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== "/auth/refresh" &&
      originalRequest.url !== "/auth/login"
    ) {
      originalRequest._retry = true;
      if (isRefreshing) {
        return refreshingPromise?.then(() => api(originalRequest));
      }
      isRefreshing = true;
      refreshingPromise = api
        .post<RefreshTokenResponse>("/auth/refresh")
        .then(() => {
          isRefreshing = false;
          refreshingPromise = null;
          return api(originalRequest);
        })
        .catch((refreshError) => {
          isRefreshing = false;
          refreshingPromise = null;
          return Promise.reject(refreshError);
        });
      return refreshingPromise;
    }
    return Promise.reject(error);
  }
);

export const useRegister = () => {
  return useMutation({
    mutationFn: async (userData: {
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
    }) => {
      const response = await api.post<AuthResponse>("/auth/register", userData);
      return response.data;
    },
  });
};

export const useLogin = () => {
  return useMutation({
    mutationFn: async ({
      email,
      password,
      rememberMe,
    }: {
      email: string;
      password: string;
      rememberMe: boolean;
    }) => {
      const response = await api.post<AuthResponse>("/auth/login", {
        email,
        password,
        rememberMe,
      });
      return response.data;
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const response = await api.post<LogoutResponse>("/auth/logout");
      return response.data;
    },
    onSuccess: () => {
      // Clear all queries on logout
      queryClient.clear();
    },
  });
};

export const useGetCurrentUser = () => {
  return useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      const response = await api.get<AuthResponse>("/auth/me");
      return response.data;
    },
    enabled: false, // Don't auto-run on mount
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useChangePassword = () => {
  return useMutation({
    mutationFn: async ({
      currentPassword,
      newPassword,
    }: {
      currentPassword: string;
      newPassword: string;
    }) => {
      const response = await api.post("/auth/change-password", {
        currentPassword,
        newPassword,
      });
      return response.data;
    },
  });
};

export const useVerifyEmail = () => {
  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await api.post(`/auth/verify-email/${userId}`);
      return response.data;
    },
  });
};

export const useVerifySelfEmail = () => {
  return useMutation({
    mutationFn: async (verificationToken: string) => {
      const response = await api.post("/auth/verify-my-email", {
        verificationToken,
      });
      return response.data;
    },
  });
};
