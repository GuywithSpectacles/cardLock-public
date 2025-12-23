import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl shadow-lg p-8 ${className}`}>
    {children}
  </div>
);

interface ButtonProps {
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
}

const Button: React.FC<ButtonProps> = ({
  type = "button",
  onClick,
  children,
  className = "",
  disabled = false,
  variant = "primary",
}) => {
  const variantStyles = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white",
    secondary: "bg-gray-500 hover:bg-gray-600 text-white",
    danger: "bg-red-500 hover:bg-red-600 text-white",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`h-10 rounded-lg px-4 font-medium text-sm flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

interface AlertProps {
  message: string;
  type: "success" | "error";
}

const Alert: React.FC<AlertProps> = ({ message, type }) => (
  <div
    className={`p-4 rounded-lg text-sm text-center ${
      type === "success"
        ? "bg-green-100 text-green-700"
        : "bg-red-100 text-red-700"
    }`}
  >
    {message}
  </div>
);

const User: React.FC = () => {
  const { user, isLoading, error, logoutUser } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    if (!user && !isLoading) {
      navigate("/login", { replace: true });
    }
  }, [user, isLoading, navigate]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message || "Logout failed. Please try again.";
      setLogoutError(errorMsg);
    }
  };

  return (
    <div className="flex flex-col items-center py-10 bg-gradient-to-b from-gray-100 to-blue-200">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <Card className="w-full">
          <div className="text-center">
            <h1 className="text-3xl font-semibold mb-4">User Dashboard</h1>
            {isLoading ? (
              <p className="text-gray-600">Loading user information...</p>
            ) : error || logoutError ? (
              <Alert type="error" message={error || logoutError} />
            ) : user ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-lg font-medium">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-lg font-medium">{user.email}</p>
                  <p className="text-lg font-medium capitalize">{user.role}</p>
                </div>
                <Button
                  onClick={handleLogout}
                  className="w-20 mx-auto"
                  variant="secondary"
                  disabled={isLoading}
                >
                  Logout
                </Button>
              </div>
            ) : (
              <Alert type="error" message="Please log in." />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default User;
