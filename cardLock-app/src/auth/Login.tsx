import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

// ✅ Input component (kept simple and correct)
interface InputProps {
  type: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  name: string;
  autoComplete?: string;
}

const Input: React.FC<InputProps> = ({
  type,
  placeholder,
  value,
  onChange,
  className = "",
  name,
  autoComplete,
}) => {
  return (
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className={`w-full h-[50px] rounded-[10px] border border-[#00000080] bg-[#0051BA08] px-[19px] py-[13px] placeholder:text-black text-[16px] font-medium font-inter focus:outline-none focus:ring-2 focus:ring-[#00529E] ${className}`}
    />
  );
};

interface ButtonProps {
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  type = "button",
  onClick,
  children,
  className = "",
  disabled = false,
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`w-full h-[50px] rounded-[10px] bg-[#00529E] text-white font-inter font-medium text-[16px] flex items-center justify-center hover:bg-[#004080] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
  >
    {children}
  </button>
);

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = "" }) => (
  <div
    className={`bg-white rounded-[20px] shadow-card py-6 px-[72px] ${className}`}
  >
    {children}
  </div>
);

const Login: React.FC = () => {
  const { loginUser, error, isLoading, user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });

  const [errors, setErrors] = useState({
    email: "",
    password: "",
    general: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && user) {
      navigate(user.role === "admin" ? "/admin/customers" : "/user/reports", {
        replace: true,
      });
    }
  }, [isLoading, user, navigate]);

  const validateForm = () => {
    const newErrors = { email: "", password: "", general: "" };
    let valid = true;

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
      valid = false;
    }

    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
      valid = false;
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors((prev) => ({ ...prev, general: "" }));

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await loginUser(formData.email, formData.password, formData.rememberMe);
    } catch (err: any) {
      let errorMsg = "Login failed. Please try again.";

      if (err.response?.data) {
        errorMsg =
          err.response.data.error?.message ||
          err.response.data.message ||
          errorMsg;
      } else if (err.message) {
        errorMsg = err.message;
      }

      setErrors((prev) => ({ ...prev, general: errorMsg }));
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="h-screen w-full flex items-center justify-center"
      style={{
        background: "linear-gradient(#DDE1E5 40%, #00529E50 100.65%)",
      }}
    >
      <Card className="w-full max-w-[686px] flex flex-col justify-center">
        <div className="flex items-center justify-center">
          <div className="flex items-center justify-center h-36 w-36 border-2 rounded-full border-black mb-14">
            <p className="text-4xl font-bold">CL</p>
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-[50px] font-medium font-inter leading-none mb-6">
            Login
          </h1>
          <p className="text-[18px] font-normal font-inter text-gray-600 leading-none">
            Lorem ipsum dolor sit amet consectetur. Pharetra
            <br />
            ultrices ut.
          </p>
        </div>

        {/* ✅ Autofill-friendly form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
          autoComplete="on"
          name="login" // helps browsers detect login form
        >
          <div>
            <Input
              type="email"
              name="username" // <-- use 'username' for Chrome autofill
              placeholder="Email"
              value={formData.email}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, email: e.target.value }))
              }
              autoComplete="username"
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1 font-inter">
                {errors.email}
              </p>
            )}
          </div>

          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, password: e.target.value }))
              }
              autoComplete="current-password"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              onClick={() => setShowPassword((v) => !v)}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {errors.password && (
            <p className="text-red-500 text-sm mt-1 font-inter">
              {errors.password}
            </p>
          )}

          {(errors.general || error) && (
            <p className="text-red-500 text-sm text-center font-inter">
              {errors.general || error}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="flex items-center justify-center">
                <svg
                  className="animate-spin h-5 w-5 mr-2 text-white"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  />
                </svg>
                Logging in...
              </div>
            ) : (
              "Login"
            )}
          </Button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-gray-600 text-[14px] font-inter">
            By accessing this system you accept the Customer Terms of
            <br />
            Use and Privacy Policy.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Login;
