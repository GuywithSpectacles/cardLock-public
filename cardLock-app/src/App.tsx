import React, { Component } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./context/AuthContext";
import Login from "./auth/Login";
import Home from "./pages/Home";
import AdminLayout from "./layout/AdminLayout";
import Layout from "./layout/UserLayout";
import ProtectedRoute from "./auth/ProtectedRoute";
import RoleBasedRoute from "./auth/RoleBasedRoute";
import UsersManagement from "./pages/admin/UsersManagement";
import { Toaster } from "react-hot-toast";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import ReportsRouter from "./pages/user/reports/ReportsRouter";
import ScheduleReport from "./pages/reports/components/scheduleReport";
import DailyPricing from "./pages/admin/AdminDailyPricing";
import UserDailyPricing from "./pages/user/UserDailyPricing";
import AdminCardLookup from "./pages/admin/AdminCardLookup";
import EditCard from "./pages/admin/EditCard";
import AdminCardRejectTransaction from "./pages/admin/AdminCardRejectTransaction";
import AdminCardStatusHistory from "./pages/admin/AdminCardStatusHistory";

// Create a QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1, // Retry failed queries once
      staleTime: 5 * 60 * 1000, // Data is fresh for 5 minutes
      refetchOnWindowFocus: false, // Disable refetch on window focus
    },
  },
});

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-full flex items-center justify-center">
          <p className="text-red-500 text-[16px] font-inter">
            Something went wrong. Please refresh the page or contact support.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ErrorBoundary>
            <Toaster position="top-right" reverseOrder={false} />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={<Home />} />
              <Route
                path="/user"
                element={
                  <ProtectedRoute>
                    <RoleBasedRoute allowedRoles={["user"]}>
                      <Layout />
                    </RoleBasedRoute>
                  </ProtectedRoute>
                }
              >
                {/* <Route path="dashboard" element={<User />} /> */}
                <Route index element={<ReportsRouter />} />
                <Route path="reports/*" element={<ReportsRouter />} />
                <Route path="schedule-report" element={<ScheduleReport/>} />
                <Route path="user-daily-pricing" element={<UserDailyPricing />} />
              </Route>
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <RoleBasedRoute allowedRoles={["admin"]}>
                      <AdminLayout />
                    </RoleBasedRoute>
                  </ProtectedRoute>
                }
              >
                <Route path="customers" element={<UsersManagement />} />
                <Route path="daily-pricing" element={<DailyPricing />} />
                <Route path="manage-cards" element={<AdminCardLookup />} />
                <Route path="edit-card/:cardNumber" element={<EditCard />} />
                <Route path="card-rejections/:cardNumber" element={<AdminCardRejectTransaction />} />
                <Route path="card-status-history/:cardNumber" element={<AdminCardStatusHistory />} />

              </Route>
              <Route path="*" element={<Navigate to="/login" />} />
            </Routes>
          </ErrorBoundary>
        </AuthProvider>
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
};

export default App;