import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { IoLogOut } from "react-icons/io5";
import { FaUserLarge } from "react-icons/fa6";
import { useAuth } from "../../context/AuthContext";

interface MenuItem {
  name: string;
  icon: React.ReactNode;
  path?: string;
}

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar: () => void;
  menuItems: MenuItem[];
}

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  toggleSidebar,
  menuItems,
}) => {
  const navigate = useNavigate();
  //   const { logout } = useAuth();
  const { user, logoutUser } = useAuth();

  const handleItemClick = () => {
    if (window.innerWidth < 768) {
      toggleSidebar();
    }
  };

  const logoutHandler = () => {
    // logout();
    logoutUser();
    navigate("/login");
  };

  return (
    <div
      className={`transition-all duration-300 flex flex-col bg-white ${isOpen ? "px-9" : "min-w-20"
        } shadow-custom-primary absolute md:relative z-50 max-h-[90%] md:max-h-full md:h-[calc(100vh - 80px)] pt-6 rounded-card ${isOpen ? "" : "hidden md:flex"
        }`}
    >
      <div className={`flex items-center justify-center py-4`}>
        <div className="flex items-center justify-center gap-4">
          <div className=" flex items-center justify-center">
            <div
              className="  w-[30px] h-[30px] rounded-full opacity-100
           bg-[linear-gradient(180deg,_#D9D9D9_0%,_#00529E_100%)]"
            ></div>
          </div>

          {isOpen && (
            <h2 className=" text-[24px] md:text-[26px] 3xl:text-[28px] text-primary-500 font-bold font-inter">
              Logo
            </h2>
          )}
        </div>
      </div>
      <div className="flex items-center w-8 h-8 justify-center absolute -right-4 top-9 lg:top-28 rounded-full border border-primary bg-white/50">
        <button
          onClick={toggleSidebar}
          className="focus:outline-none text-primary-dark"
        >
          {isOpen ? (
            <div>
              <span className="hidden md:block">
                <ChevronLeft />
              </span>
              <span className="md:hidden">
                <X />
              </span>
            </div>
          ) : (
            <div className="hidden md:block">
              <span className="hidden md:block">
                <ChevronRight />
              </span>
              <span className="md:hidden">
                <X />
              </span>
            </div>
          )}
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto mt-6 lg:mt-10 flex flex-col justify-between ">
        <li>
          {menuItems.map((item) =>
            item.path ? (
              <NavLink
                to={item.path}
                key={item.name}
                onClick={() => handleItemClick()}
              >
                {({ isActive }) => (
                  <div
                    className={`relative flex justify-start my-10 ${isOpen ? " " : "justify-center"
                      } `}
                  >
                    <div
                      className={` flex items-center py-3 px-5 ${isOpen ? " px-5" : "px-3"
                        } rounded-full  ${isActive ? "bg-primary-500 text-white" : "text-black/70"
                        }`}
                    >
                      {/* Icon */}
                      <span className="flex-shrink-0 text:sm lg:text-lg 3xl:text-xl ">
                        {item.icon}
                      </span>

                      {/* Label */}
                      {isOpen && (
                        <span className="ml-3 whitespace-nowrap overflow-hidden overflow-ellipsis text-xs 3xl:text-sm font-inter ">
                          {item.name}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </NavLink>
            ) : null
          )}

          {/* Logout item - styled exactly like menu items */}
          <div onClick={logoutHandler} className="cursor-pointer">
            <div
              className={`relative flex justify-start my-10 ${isOpen ? " " : "justify-center"
                } `}
            >
              <div
                className={`flex items-center py-3 px-5 ${isOpen ? "px-5" : "px-3"
                  } rounded-full text-black/70 hover:text-black/90`}
              >
                {/* Icon */}
                <span className="flex-shrink-0 text:sm lg:text-lg 3xl:text-xl">
                  <IoLogOut />
                </span>

                {/* Label */}
                {isOpen && (
                  <span className="ml-3 whitespace-nowrap overflow-hidden overflow-ellipsis text-xs 3xl:text-sm font-inter">
                    Logout
                  </span>
                )}
              </div>
            </div>
          </div>
        </li>

        <li>
          <div
            className={`relative flex justify-start my-5 ${isOpen ? " " : "justify-center"
              } `}
          >
            <div
              className={`flex items-center py-3 px-5 ${isOpen ? "px-5" : "px-3"
                } rounded-full text-black/70 hover:text-black/90`}
            >
              {/* Icon */}
              <span className="flex-shrink-0 text:sm lg:text-lg 3xl:text-xl bg-[#B1B1B1] text-white rounded-full p-1.5">
                <FaUserLarge />
              </span>

              {/* Label */}
              {isOpen && (
                <span className="ml-3 whitespace-nowrap overflow-hidden overflow-ellipsis text-xs 3xl:text-sm font-inter">
                  {user?.firstName || "User Name"}
                </span>
              )}
            </div>
          </div>
        </li>
      </ul>
    </div>
  );
};

export default Sidebar;
