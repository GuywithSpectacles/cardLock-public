import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { MdDashboard, MdReport } from "react-icons/md";
import Sidebar from "../components/Layout/Sidebar";
import Header from "../components/Layout/Header";


const Layout = () => {
  const menuItems = [
    {
      name: "Reports",
      icon: <MdDashboard />,
      path: "reports",
    },
    {
      name: "Schedule Report",
      icon: <MdReport />,
      path: "schedule-report",
    },
      {
      name: "Daily Pricing",
      icon: <MdReport />,
      path: "user-daily-pricing",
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
        <main className="flex-1 overflow-auto p-4 md:p-[33px]  bg-white h-full w-full  shadow-custom-primary  mt-0  rounded-card ">
          {<Outlet />}
        </main>
      </div>
    </div>
  );
};

export default Layout;
