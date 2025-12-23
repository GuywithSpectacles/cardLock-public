import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    let isMounted = true;

    const redirectUser = () => {
      if (!isMounted || isLoading) return;

      if (user) {
        navigate(user.role === "admin" ? "/admin/customer" : "/user", {
          replace: true,
        });
      } else {
        navigate("/login", { replace: true });
      }
    };

    redirectUser();

    return () => {
      isMounted = false;
    };
  }, [user, isLoading, navigate]);

  return (
    <div className="h-screen flex items-center justify-center bg-gradient-to-b from-gray-100 to-blue-200">
      <div className="flex flex-row gap-2">
        <div className="w-4 h-4 rounded-full bg-primary-500 animate-bounce [animation-delay:.7s]"></div>
        <div className="w-4 h-4 rounded-full bg-primary-500 animate-bounce [animation-delay:.3s]"></div>
        <div className="w-4 h-4 rounded-full bg-primary-500 animate-bounce [animation-delay:.7s]"></div>
      </div>
    </div>
  );
};

export default Home;
