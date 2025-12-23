import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { MdDashboard } from "react-icons/md";
import Sidebar from "../components/Layout/Sidebar";
import Header from "../components/Layout/Header";

const AdminLayout = () => {
  const menuItems = [
    {
      name: "Customer",
      icon: <MdDashboard />,
      path: "customers",
    },
    {
      name: "Daily Pricing",
      icon: <MdDashboard />,
      path: "daily-pricing",
    },
    {
      name: "Manage Cards",
      icon: <MdDashboard />,
      path: "manage-cards",
    },
  ];

  const isMobile = window.innerWidth < 768;
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobile);
  const location = useLocation();

  // Get the active menu item based on current path
  const getActiveMenuItem = () => {
    const currentPath = location.pathname.split("/").pop() || "";
    const activeItem = menuItems.find(
      (item) =>
        item.path === currentPath || location.pathname.includes(item.path)
    );
    return activeItem?.name || "Dashboard";
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="flex  w-full h-screen bg-[#F1F1F1] gap-5">
      <Sidebar
        isOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
        menuItems={menuItems}
      />
      <div></div>
      <div className="flex flex-col  overflow-hidden w-full gap-5 py-4 pr-9">
        <Header
          toggleSidebar={toggleSidebar}
          activeMenuItem={getActiveMenuItem()}
        />
        <main className="">
          {<Outlet />}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
