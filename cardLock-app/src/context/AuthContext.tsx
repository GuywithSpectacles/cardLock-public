import React, { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  useGetCurrentUser,
  useLogin,
  useLogout,
  useRegister,
} from "../api/api";
import type { User } from "../types";
import toast from "react-hot-toast";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: string;
  loginUser: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<void>;
  logoutUser: () => Promise<void>;
  registerUser: (userData: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [isInitialized, setIsInitialized] = useState(false);
  const { isLoading: isUserLoading, refetch: refetchUser } =
    useGetCurrentUser();
  const loginMutation = useLogin();
  const logoutMutation = useLogout();
  const registerMutation = useRegister();

  const refreshUser = async () => {
    setError("");
    try {
      const result = await refetchUser();
      if (result.data?.data?.user) {
        setUser(result.data.data.user);
      }
    } catch (err: any) {
      setUser(null);
    }
  };

  // Handle initial user data fetch
  // useEffect(() => {
  //   if (!isUserLoading) {
  //     if (currentUserData?.data?.user) {
  //       setUser(currentUserData.data.user);
  //     } else if (userError) {
  //       setUser(null);
  //     }
  //     setIsInitialized(true);
  //   }
  // }, [currentUserData, isUserLoading, userError]);
  // Check auth on mount only once
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const result = await refetchUser();
        if (result.data?.data?.user) {
          setUser(result.data.data.user);
        }
      } catch (err) {
        // No valid session
        setUser(null);
      } finally {
        setIsInitialized(true);
      }
    };

    checkAuth();
  }, []); // Empty dependency array - run once on mount
  const loginUser = async (
    email: string,
    password: string,
    rememberMe: boolean
  ) => {
    setError("");
    try {
      const response = await loginMutation.mutateAsync({
        email,
        password,
        rememberMe,
      });

      // Set user first
      setUser(response.data.user);

      // Then navigate after a small delay to ensure state is updated
      toast.success("Login successful");
      setTimeout(() => {
        const redirectPath =
          response.data.user.role === "admin"
            ? "/admin/customers"
            : "/user/reports";
        navigate(redirectPath, { replace: true });
      }, 0);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || "Login failed";
      setError(errorMessage);
      throw err;
    }
  };

  const logoutUser = async () => {
    setError("");
    try {
      // Clear user state first
      setUser(null);

      // Call logout API
      await logoutMutation.mutateAsync();

      // Navigate to login
      toast.success("Logout successful");
      navigate("/login", { replace: true });
    } catch (err: any) {
      // Even if API call fails, still log out locally
      setUser(null);
      setError(err.response?.data?.message || "Logout failed");
      toast.error("Logout failed");
      navigate("/login", { replace: true });
    }
  };

  const registerUser = async (userData: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }) => {
    setError("");
    try {
      const response = await registerMutation.mutateAsync(userData);

      // Set user first
      setUser(response.data.user);

      // Then navigate after a small delay
      setTimeout(() => {
        const redirectPath =
          response.data.user.role === "admin"
            ? "/admin/customers"
            : "/user/reports";
        navigate(redirectPath, { replace: true });
      }, 0);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || "Registration failed";
      setError(errorMessage);
      throw err;
    }
  };

  const isLoading =
    isUserLoading ||
    loginMutation.isPending ||
    logoutMutation.isPending ||
    registerMutation.isPending;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        loginUser,
        logoutUser,
        registerUser,
        refreshUser,
      }}
    >
      {isInitialized ? (
        children
      ) : (
        <div className="h-screen flex items-center justify-center bg-gradient-to-b from-gray-100 to-blue-200">
          <div className="flex flex-row gap-2">
            <div className="w-4 h-4 rounded-full bg-primary-500 animate-bounce [animation-delay:.7s]"></div>
            <div className="w-4 h-4 rounded-full bg-primary-500 animate-bounce [animation-delay:.3s]"></div>
            <div className="w-4 h-4 rounded-full bg-primary-500 animate-bounce [animation-delay:.7s]"></div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
