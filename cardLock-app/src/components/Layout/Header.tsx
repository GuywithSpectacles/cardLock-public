import React, { useEffect, useRef } from "react";
import { MenuIcon } from "lucide-react";

interface HeaderProps {
  toggleSidebar: () => void;
  activeMenuItem?: string;
}

const Header: React.FC<HeaderProps> = ({
  toggleSidebar,
  activeMenuItem,
}: HeaderProps) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        console.log("Clicked outside dropdown");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="bg-white  shadow-custom-primary w-full  rounded-md">
      <div className="flex items-center justify-between py-5 px-4 md:px-6 lg:px-6 ">
        <div className="flex items-center">
          <button
            onClick={toggleSidebar}
            className="md:hidden text-primary mr-2 text-primary-dark "
          >
            <MenuIcon />
          </button>
          {/* Show active menu item name on left for desktop, menu icon only for mobile */}
          <div className="hidden md:block">
            <h1 className="text-xl font-medium font-inter text-gray-800">
              {activeMenuItem || "Dashboard"}
            </h1>
          </div>
        </div>

        {/* User profile dropdown (keep your existing user dropdown code here) */}
        <div className="flex items-center">{/* Your user dropdown code */}</div>
      </div>
    </header>
  );
};

export default Header;
